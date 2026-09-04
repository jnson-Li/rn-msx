import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { AppState, StyleSheet, View } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import NetInfo from '@react-native-community/netinfo'

import { checkAppVersion } from '@/api/app-version'
import { AppVersionUpdateContent } from '@/components/AppVersionUpdateModal'
import { useModalStack } from '@/components/ModalStackProvider'
import {
    APP_VERSION_CHECK_CACHE_KEY,
    APP_VERSION_MODAL_LAST_SHOWN_KEY,
    getTodayKey,
} from '@/utils/appVersion'
import { useTranslation } from 'react-i18next'

const AppVersionGateContext = createContext({
    forceUpgradeVisible: false,
})

const APP_VERSION_MODAL_ID = 'app-version-update'

const styles = StyleSheet.create({
    root: {
        flex: 1,
    },
})

export const useAppVersionGate = () => useContext(AppVersionGateContext)

export default function AppVersionGateProvider({ children }) {
    const [versionInfo, setVersionInfo] = useState(null)
    const [modalVisible, setModalVisible] = useState(false)
    const { showModal, hideModal } = useModalStack()
    const forceUpgradeVisible = modalVisible && !!versionInfo?.forceUpgrade
    const mountedRef = useRef(true)
    const lastNetworkAvailableRef = useRef(null)
    const triedReachabilityUnknownRef = useRef(false)
    const appStateRef = useRef(AppState.currentState)
    const { i18n } = useTranslation()
    const languageRef = useRef(i18n.language)

    const loadAppVersion = useCallback(async () => {
        try {
            const res = await checkAppVersion()
            const nextVersionInfo = res?.data
            await AsyncStorage.setItem(
                APP_VERSION_CHECK_CACHE_KEY,
                JSON.stringify(nextVersionInfo || null),
            )

            if (!mountedRef.current) return

            if (!nextVersionInfo?.hasNewVersion) {
                setVersionInfo(null)
                setModalVisible(false)
                return
            }

            if (nextVersionInfo.forceUpgrade) {
                setVersionInfo(nextVersionInfo)
                setModalVisible(true)
                return
            }

            const today = getTodayKey()
            const lastShownDay = await AsyncStorage.getItem(APP_VERSION_MODAL_LAST_SHOWN_KEY)

            if (!mountedRef.current || lastShownDay === today) return

            await AsyncStorage.setItem(APP_VERSION_MODAL_LAST_SHOWN_KEY, today)

            if (!mountedRef.current) return

            setVersionInfo(nextVersionInfo)
            setModalVisible(true)
        } catch (error) {
            console.log('[AppVersionCheck] failed:', error?.message || error)
        }
    }, [])

    useEffect(() => {
        if (languageRef.current === i18n.language) return

        languageRef.current = i18n.language
        loadAppVersion()
    }, [loadAppVersion, i18n.language])

    useEffect(() => {
        const sub = AppState.addEventListener('change', (nextState) => {
            const prevState = appStateRef.current

            if (
                (prevState === 'background' || prevState === 'inactive') &&
                nextState === 'active'
            ) {
                loadAppVersion()
            }

            appStateRef.current = nextState
        })

        return () => sub.remove()
    }, [loadAppVersion])

    useEffect(() => {
        mountedRef.current = true

        const syncNetworkState = (state) => {
            console.log('[NetworkState] >', state)
            const isConnected = state?.isConnected === true
            const isReachable = state?.isInternetReachable
            const isNetworkAvailable = isConnected && isReachable === true
            const canTryBeforeReachabilitySettles = isConnected && isReachable == null

            if (!isConnected || isReachable === false) {
                lastNetworkAvailableRef.current = false
                triedReachabilityUnknownRef.current = false
                return
            }

            if (isNetworkAvailable) {
                const wasNetworkAvailable = lastNetworkAvailableRef.current
                lastNetworkAvailableRef.current = true
                triedReachabilityUnknownRef.current = false

                if (wasNetworkAvailable !== true) {
                    loadAppVersion()
                }
                return
            }

            if (
                canTryBeforeReachabilitySettles &&
                lastNetworkAvailableRef.current !== true &&
                !triedReachabilityUnknownRef.current
            ) {
                triedReachabilityUnknownRef.current = true
                loadAppVersion()
            }

            lastNetworkAvailableRef.current = false
        }

        NetInfo.fetch().then((state) => {
            syncNetworkState(state)
        })

        const unsubscribe = NetInfo.addEventListener((state) => {
            syncNetworkState(state)
        })

        return () => {
            mountedRef.current = false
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
            <View style={styles.root}>{children}</View>
        </AppVersionGateContext.Provider>
    )
}
