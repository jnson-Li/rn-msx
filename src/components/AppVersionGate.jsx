import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'

import { checkAppVersion } from '@/api/app-version'
import { AppVersionUpdateContent } from '@/components/AppVersionUpdateModal'
import { useModalStack } from '@/components/ModalStackProvider'
import {
    APP_VERSION_CHECK_CACHE_KEY,
    APP_VERSION_MODAL_LAST_SHOWN_KEY,
    getTodayKey,
} from '@/utils/appVersion'

const AppVersionGateContext = createContext({
    forceUpgradeVisible: false,
})

const APP_VERSION_MODAL_ID = 'app-version-update'

const styles = StyleSheet.create({
    root: {
        flex: 1,
    },
    blocker: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 1000,
        elevation: 1000,
        backgroundColor: 'transparent',
    },
})

export const useAppVersionGate = () => useContext(AppVersionGateContext)

export default function AppVersionGateProvider({ children }) {
    const [versionInfo, setVersionInfo] = useState(null)
    const [modalVisible, setModalVisible] = useState(false)
    const [checking, setChecking] = useState(true)
    const { showModal, hideModal } = useModalStack()
    const forceUpgradeVisible = modalVisible && !!versionInfo?.forceUpgrade

    useEffect(() => {
        let disposed = false

        const loadAppVersion = async () => {
            try {
                const res = await checkAppVersion()
                console.log('[AppVersionCheck] >', res)
                const nextVersionInfo = res?.data
                await AsyncStorage.setItem(
                    APP_VERSION_CHECK_CACHE_KEY,
                    JSON.stringify(nextVersionInfo || null),
                )

                if (disposed || !nextVersionInfo?.hasNewVersion) return

                if (nextVersionInfo.forceUpgrade) {
                    setVersionInfo(nextVersionInfo)
                    setModalVisible(true)
                    return
                }

                const today = getTodayKey()
                const lastShownDay = await AsyncStorage.getItem(APP_VERSION_MODAL_LAST_SHOWN_KEY)

                if (disposed || lastShownDay === today) return

                await AsyncStorage.setItem(APP_VERSION_MODAL_LAST_SHOWN_KEY, today)

                if (disposed) return

                setVersionInfo(nextVersionInfo)
                setModalVisible(true)
            } catch (error) {
                console.log('[AppVersionCheck] failed:', error?.message || error)
                await AsyncStorage.removeItem(APP_VERSION_CHECK_CACHE_KEY)
            } finally {
                if (!disposed) {
                    setChecking(false)
                }
            }
        }

        loadAppVersion()

        return () => {
            disposed = true
        }
    }, [])

    useEffect(() => {
        if (!modalVisible || !versionInfo) {
            hideModal(APP_VERSION_MODAL_ID)
            return
        }

        const isForceUpgrade = !!versionInfo.forceUpgrade

        showModal({
            id: APP_VERSION_MODAL_ID,
            priority: isForceUpgrade ? 100 : 20,
            closable: !isForceUpgrade,
            onClose: () => setModalVisible(false),
            content: (
                <AppVersionUpdateContent
                    versionInfo={versionInfo}
                    onClose={() => setModalVisible(false)}
                />
            ),
        })

        return () => {
            hideModal(APP_VERSION_MODAL_ID)
        }
    }, [hideModal, modalVisible, showModal, versionInfo])

    const contextValue = useMemo(
        () => ({
            forceUpgradeVisible,
        }),
        [forceUpgradeVisible],
    )

    return (
        <AppVersionGateContext.Provider value={contextValue}>
            <View style={styles.root}>
                {children}
                {checking ? (
                    <Pressable
                        style={styles.blocker}
                        onPress={() => {}}
                        accessibilityElementsHidden
                        importantForAccessibility="no-hide-descendants"
                    />
                ) : null}
            </View>
        </AppVersionGateContext.Provider>
    )
}
