import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import NetInfo from '@react-native-community/netinfo'

import { checkAppVersion } from '@/api/app-version'
import { AppVersionUpdateContent } from '@/components/AppVersionUpdateModal'
import AppText from '@/components/AppText'
import { useModalStack } from '@/components/ModalStackProvider'
import {
    APP_VERSION_CHECK_CACHE_KEY,
    APP_VERSION_MODAL_LAST_SHOWN_KEY,
    getTodayKey,
} from '@/utils/appVersion'
import { useTranslation } from 'react-i18next'
import { hideNativeSplashOnce } from '@/utils/native-splash'
import { jsTheme } from '@/theme/jstheme'
import { useSelector } from 'react-redux'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'

const AppVersionGateContext = createContext({
    forceUpgradeVisible: false,
})

const APP_VERSION_MODAL_ID = 'app-version-update'

const styles = StyleSheet.create({
    root: {
        flex: 1,
    },
    gateFallback: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: proportionalScale(24),
    },
    gateTitle: {
        fontSize: proportionalFontScale(20),
        lineHeight: proportionalFontScale(28),
        textAlign: 'center',
    },
})

export const useAppVersionGate = () => useContext(AppVersionGateContext)

function AppNetworkRequiredFallback() {
    const { t } = useTranslation()
    const { theme } = useSelector((state) => state.user)
    const palette = jsTheme[theme] || jsTheme.light

    return (
        <View style={[styles.gateFallback, { backgroundColor: palette.bgColor }]}>
            <AppText className="text-[--color-text]" style={styles.gateTitle} fontFamily="bold">
                {t('app_network_required_title', {
                    defaultValue: 'App需要联网使用',
                })}
            </AppText>
        </View>
    )
}

export default function AppVersionGateProvider({ children }) {
    const [versionInfo, setVersionInfo] = useState(null)
    const [modalVisible, setModalVisible] = useState(false)
    const [networkGatePassed, setNetworkGatePassed] = useState(false)
    const { showModal, hideModal } = useModalStack()
    const forceUpgradeVisible = modalVisible && !!versionInfo?.forceUpgrade

    const loadAppVersion = useCallback(async () => {
        try {
            const res = await checkAppVersion()
            console.log('[AppVersionCheck] >', res)
            const nextVersionInfo = res?.data
            await AsyncStorage.setItem(
                APP_VERSION_CHECK_CACHE_KEY,
                JSON.stringify(nextVersionInfo || null),
            )

            if (!nextVersionInfo?.hasNewVersion) {
                setModalVisible(false)
                setVersionInfo(null)
                return
            }

            if (nextVersionInfo.forceUpgrade) {
                setVersionInfo(nextVersionInfo)
                setModalVisible(true)
                return
            }

            const today = getTodayKey()
            const lastShownDay = await AsyncStorage.getItem(APP_VERSION_MODAL_LAST_SHOWN_KEY)

            if (lastShownDay === today) return

            await AsyncStorage.setItem(APP_VERSION_MODAL_LAST_SHOWN_KEY, today)

            setVersionInfo(nextVersionInfo)
            setModalVisible(true)
        } catch (error) {
            console.log('[AppVersionCheck] failed:', error?.message || error)
        }
    }, [])

    useEffect(() => {
        const syncNetworkGate = async (isConnected) => {
            const nextNetworkGatePassed = isConnected === true
            setNetworkGatePassed(nextNetworkGatePassed)

            if (nextNetworkGatePassed) {
                loadAppVersion()
                return
            }

            setModalVisible(false)
            await hideNativeSplashOnce()
        }

        NetInfo.fetch().then((state) => {
            syncNetworkGate(state.isConnected)
        })

        const unsubscribe = NetInfo.addEventListener((state) => {
            syncNetworkGate(state.isConnected)
        })

        return () => {
            unsubscribe()
        }
    }, [loadAppVersion])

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
                {networkGatePassed ? children : <AppNetworkRequiredFallback />}
            </View>
        </AppVersionGateContext.Provider>
    )
}
