import { useState, useCallback, useRef } from 'react'
import type { RefObject } from 'react'
import type WebView from 'react-native-webview'
import { useTranslation } from 'react-i18next'

import {
    parseBridgeMessage,
    makeSuccessScript,
    makeCancelScript,
    makeErrorScript,
} from './OAuthBridge'
import {
    agreePrivacyAgreement,
    fetchAuthorizeCode,
    fetchPrivacyAgreementStatus,
    OpenPlatformError,
} from './openPlatformClient'
import type { OAuthRequest, AppDisplayInfo, UseOAuthOptions } from './types'
import { getWebAuthDomain, validateUrlAgainstWebAuthDomain } from './webAuthDomain'

type ModalMode = 'oauth' | 'privacy'

interface ModalState {
    visible: boolean
    mode: ModalMode
    appInfo: AppDisplayInfo | null
    loading: boolean
}

interface PendingOAuth {
    request: OAuthRequest
    webViewRef: RefObject<WebView | null>
    appInfo?: AppDisplayInfo
}

interface UseOAuthReturn {
    handleBridgeMessage: (rawData: string, webViewRef: RefObject<WebView | null>) => void
    modalProps: {
        visible: boolean
        mode: ModalMode
        appInfo: AppDisplayInfo | null
        loading: boolean
        onConfirm: () => void
        onCancel: () => void
    }
}

export function useOAuth({
    config,
    getSession,
    getAppInfo,
    onCancel,
}: UseOAuthOptions): UseOAuthReturn {
    const { t } = useTranslation()
    const [modal, setModal] = useState<ModalState>({
        visible: false,
        mode: 'oauth',
        appInfo: null,
        loading: false,
    })

    const pendingRef = useRef<PendingOAuth | null>(null)

    const closeModal = useCallback(() => {
        setModal({ visible: false, mode: 'oauth', appInfo: null, loading: false })
        pendingRef.current = null
    }, [])

    const rejectOAuth = useCallback(
        (webViewRef: RefObject<WebView | null>, message: string) => {
            closeModal()
            webViewRef.current?.injectJavaScript(makeErrorScript({ message, code: 403 }))
        },
        [closeModal],
    )

    const validateRedirectUri = useCallback(
        (
            request: OAuthRequest,
            webViewRef: RefObject<WebView | null>,
            webAuthDomain?: string,
        ): boolean => {
            if (!request.redirectUri) return true
            const check = validateUrlAgainstWebAuthDomain(request.redirectUri, webAuthDomain)
            if (!check.ok) {
                const message =
                    check.code === 'invalid_url'
                        ? t('web_game_invalid_url')
                        : t('web_game_domain_unauthorized', { hostname: check.hostname ?? '' })
                rejectOAuth(webViewRef, message)
                return false
            }
            return true
        },
        [rejectOAuth, t],
    )

    const authorizeAndCallback = useCallback(
        async (pending: PendingOAuth) => {
            try {
                const session = await Promise.resolve(getSession())
                const { code, autoLogin } = await fetchAuthorizeCode(config, {
                    appId: pending.request.appId,
                    session,
                    redirectUri: pending.request.redirectUri,
                })

                closeModal()
                pending.webViewRef.current?.injectJavaScript(makeSuccessScript({ code, autoLogin }))
            } catch (err) {
                setModal((prev: ModalState) => ({ ...prev, loading: false }))

                const message =
                    err instanceof OpenPlatformError
                        ? err.message
                        : ((err as Error).message ?? t('web_game_oauth_failed'))
                const statusCode = err instanceof OpenPlatformError ? err.statusCode : 0

                closeModal()
                pending.webViewRef.current?.injectJavaScript(
                    makeErrorScript({ message, code: statusCode }),
                )
            }
        },
        [config, getSession, closeModal, t],
    )

    const checkPrivacyAgreementAndContinue = useCallback(
        async (pending: PendingOAuth, info: AppDisplayInfo) => {
            const privacyAgreement = info.extraInfo?.privacyAgreement
            const privacyAgreementEnabled = privacyAgreement?.enabled === true

            //调试关闭 隐私协议每次必出现
            if (!privacyAgreementEnabled) {
                await authorizeAndCallback(pending)
                return
            }

            try {
                const session = await Promise.resolve(getSession())
                const status = await fetchPrivacyAgreementStatus(config, {
                    appId: pending.request.appId,
                    session,
                })

                if (status.agreed) {
                    await authorizeAndCallback(pending)
                    return
                }

                pendingRef.current = { ...pending, appInfo: info }
                setModal({
                    visible: true,
                    mode: 'privacy',
                    appInfo: {
                        ...info,
                        extraInfo: {
                            ...(info.extraInfo ?? {}),
                            privacyAgreement: {
                                enabled: true,
                                title: status.title || privacyAgreement.title,
                                content: status.content || privacyAgreement.content,
                            },
                        },
                    },
                    loading: false,
                })
            } catch (err) {
                const message =
                    err instanceof OpenPlatformError
                        ? err.message
                        : ((err as Error).message ?? t('web_game_privacy_status_failed'))
                rejectOAuth(pending.webViewRef, message)
            }
        },
        [authorizeAndCallback, config, getSession, rejectOAuth, t],
    )

    const proceedWithAppInfo = useCallback(
        (request: OAuthRequest, webViewRef: RefObject<WebView | null>, info: AppDisplayInfo) => {
            const webAuthDomain = getWebAuthDomain(info.extraInfo)
            if (!validateRedirectUri(request, webViewRef, webAuthDomain)) return

            const autoLogin =
                typeof info.extraInfo?.autoLogin === 'boolean' ? info.extraInfo.autoLogin : true
            const pending: PendingOAuth = { request, webViewRef, appInfo: info }
            pendingRef.current = pending

            if (autoLogin) {
                setModal({ visible: false, mode: 'oauth', appInfo: null, loading: false })
                void checkPrivacyAgreementAndContinue(pending, info)
                return
            }

            setModal({ visible: true, mode: 'oauth', appInfo: info, loading: false })
        },
        [checkPrivacyAgreementAndContinue, validateRedirectUri],
    )

    const handleBridgeMessage = useCallback(
        (rawData: string, webViewRef: RefObject<WebView | null>) => {
            const msg = parseBridgeMessage(rawData)
            if (!msg || msg.type !== 'requestOAuth') return

            const request = msg.payload
            pendingRef.current = { request, webViewRef }

            const defaultInfo: AppDisplayInfo = {
                appId: request.appId,
                name: request.appId,
                permissions: [t('web_game_oauth_perm_default')],
            }

            if (getAppInfo) {
                Promise.resolve(getAppInfo(request.appId))
                    .then((info) => {
                        void proceedWithAppInfo(request, webViewRef, info)
                    })
                    .catch(() => {
                        if (request.redirectUri) {
                            rejectOAuth(webViewRef, t('web_game_oauth_config_load_failed'))
                            return
                        }
                        authorizeAndCallback({ request, webViewRef })
                    })
                return
            }

            setModal({ visible: true, mode: 'oauth', appInfo: defaultInfo, loading: false })
        },
        [getAppInfo, authorizeAndCallback, proceedWithAppInfo, rejectOAuth, t],
    )

    const handleConfirm = useCallback(async () => {
        const pending = pendingRef.current
        if (!pending) return

        setModal((prev: ModalState) => ({ ...prev, loading: true }))

        if (modal.mode === 'privacy') {
            try {
                const session = await Promise.resolve(getSession())
                await agreePrivacyAgreement(config, {
                    appId: pending.request.appId,
                    session,
                })
            } catch (err) {
                const message =
                    err instanceof OpenPlatformError
                        ? err.message
                        : ((err as Error).message ?? t('web_game_privacy_agree_failed'))
                const statusCode = err instanceof OpenPlatformError ? err.statusCode : 0

                closeModal()
                pending.webViewRef.current?.injectJavaScript(
                    makeErrorScript({ message, code: statusCode }),
                )
                return
            }

            await authorizeAndCallback(pending)
            return
        }

        if (pending.appInfo) {
            await checkPrivacyAgreementAndContinue(pending, pending.appInfo)
            return
        }

        await authorizeAndCallback(pending)
    }, [
        authorizeAndCallback,
        checkPrivacyAgreementAndContinue,
        closeModal,
        config,
        getSession,
        modal.mode,
        t,
    ])

    const handleCancel = useCallback(() => {
        const pending = pendingRef.current
        closeModal()
        pending?.webViewRef.current?.injectJavaScript(makeCancelScript())
        onCancel?.()
    }, [closeModal, onCancel])

    return {
        handleBridgeMessage,
        modalProps: {
            visible: modal.visible,
            mode: modal.mode,
            appInfo: modal.appInfo,
            loading: modal.loading,
            onConfirm: handleConfirm,
            onCancel: handleCancel,
        },
    }
}
