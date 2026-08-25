/**
 * GameWebView — 小游戏 H5 容器
 *
 * 通过 JSBridge 串联 OAuth 授权与资金划转授权流程。
 * - OAuth 直连开放平台 /oauth/authorize
 * - 资金划转走开放平台 native precheck/confirm
 * - H5 链接跳转：onOpenWindow / onShouldStartLoadWithRequest 拦截后按 webAuthDomain 分流
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
    ActivityIndicator,
    Alert,
    Linking,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native'
import WebView, { WebViewMessageEvent } from 'react-native-webview'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useTranslation } from 'react-i18next'

import { useToast } from '@/hooks/useToast.jsx'
import { INJECT_SCRIPT } from './sdk/OAuthBridge'
import {
    ensureSavePhotoPermission,
    parseSaveImageMessage,
    saveBase64ImageToAlbum,
} from './sdk/saveImageBridge'
import { OAuthModal } from './sdk/OAuthModal'
import { TransferAuthModal } from './sdk/TransferAuthModal'
import { useOAuth } from './sdk/useOAuth'
import { useTransferAuth } from './sdk/useTransferAuth'
import { fetchAppDetail } from './sdk/openPlatformClient'
import {
    confirmTransferViaOpenPlatform,
    fetchTransferPrecheckViaOpenPlatform,
} from './sdk/transferClient'
import { openExternalUrl, resolveLinkNavigationAction } from './sdk/linkNavigation'
import {
    getWebAuthDomain,
    validateUrlAgainstWebAuthDomain,
    type WebAuthDomainErrorCode,
} from './sdk/webAuthDomain'
import type {
    AppDisplayInfo,
    OpenPlatformConfig,
    TransferAuthRequest,
    TransferAuthResult,
    TransferPrecheckResult,
    TransferAuthModalThemeMode,
} from './sdk/types'
import { jsTheme } from '@/theme/jstheme'
import { getDeviceInfo } from '@/utils/device-info'
import { resolveWebGameApiBaseURL } from '@/utils/agentDomainSelector'

const envApiBase = (process.env.EXPO_PUBLIC_VITE_API_PATH ?? '').replace(/\/+$/, '')

const openPlatformConfig: OpenPlatformConfig = {
    baseUrl: `${envApiBase}/open-api`,
    authorizePath: '/oauth/authorize',
    appDetailPath: '/apps',
    privacyAgreementPath: '/apps',
    nativeTransferPrecheckPath: '/transfer/native/precheck',
    nativeTransferConfirmPath: '/transfer/native/confirm',
}

async function getOpenPlatformConfig(): Promise<OpenPlatformConfig> {
    const apiBase = await resolveWebGameApiBaseURL()
    openPlatformConfig.baseUrl = `${apiBase}/open-api`
    return openPlatformConfig
}

async function getSession(): Promise<string> {
    const token = await AsyncStorage.getItem('token')
    return token ?? ''
}

async function precheckTransfer(request: TransferAuthRequest): Promise<TransferPrecheckResult> {
    if (request.type === 'withdraw') {
        return {
            coreBalance: '',
            securityVerification: {
                required: false,
                verificationType: '',
                safeWindowBlocked: false,
                blockedReason: '',
            },
            canConfirm: true,
        }
    }

    return fetchTransferPrecheckViaOpenPlatform(
        { config: await getOpenPlatformConfig(), getSession },
        request,
    )
}

async function confirmTransfer(
    request: TransferAuthRequest,
    verificationCode?: string,
): Promise<TransferAuthResult> {
    return confirmTransferViaOpenPlatform(
        { config: await getOpenPlatformConfig(), getSession },
        request,
        verificationCode,
    )
}

type LoadState = 'checking' | 'ready' | 'blocked'

interface GameWebViewProps {
    appId: string
    uri: string
    title?: string
    onBack?: () => void
    /** 划转弹窗主题，默认 dark */
    theme?: TransferAuthModalThemeMode
}

type DomainBlockError = {
    code: WebAuthDomainErrorCode
    hostname?: string
}

export function GameWebView({ appId, uri, onBack, theme = 'dark' }: GameWebViewProps) {
    const { t } = useTranslation()
    const toast = useToast() as { show: (options: Record<string, unknown>) => void } | null
    const themeColors = useMemo(() => jsTheme[theme], [theme])
    const webViewRef = useRef<WebView>(null)
    const appInfoRef = useRef<AppDisplayInfo | null>(null)
    const checkedAppIdRef = useRef<string | null>(null)
    const [loadState, setLoadState] = useState<LoadState>('checking')
    const [blockError, setBlockError] = useState<DomainBlockError | null>(null)
    const [appInfo, setAppInfo] = useState<AppDisplayInfo | null>(null)
    const [containerReady, setContainerReady] = useState(false)
    const [webLoading, setWebLoading] = useState(true)
    const [initialLoadDone, setInitialLoadDone] = useState(false)

    const webAuthDomain = useMemo(() => getWebAuthDomain(appInfo?.extraInfo), [appInfo?.extraInfo])

    const webViewHeaders = useMemo(
        () => ({
            ...getDeviceInfo(),
        }),
        [],

    )

    const blockMessage = useMemo(() => {
        if (!blockError) return ''
        if (blockError.code === 'invalid_url') {
            return t('web_game_invalid_url')
        }
        return t('web_game_domain_unauthorized', { hostname: blockError.hostname ?? '' })
    }, [blockError, t])

    useEffect(() => {
        setInitialLoadDone(false)
        setWebLoading(true)
    }, [uri])

    useEffect(() => {
        let cancelled = false

        const applyDomainValidation = (detail: AppDisplayInfo | null) => {
            const check = validateUrlAgainstWebAuthDomain(uri, getWebAuthDomain(detail?.extraInfo))
            if (!check.ok) {
                setBlockError({ code: check.code, hostname: check.hostname })
                setLoadState('blocked')
                return
            }

            setLoadState('ready')
        }

        async function checkDomain() {
            setBlockError(null)

            const canReuseAppInfo = checkedAppIdRef.current === appId && appInfoRef.current
            if (canReuseAppInfo) {
                applyDomainValidation(appInfoRef.current)
                return
            }

            setLoadState('checking')

            try {
                const detail = await fetchAppDetail(await getOpenPlatformConfig(), appId)
                if (cancelled) return

                appInfoRef.current = detail
                checkedAppIdRef.current = appId
                setAppInfo(detail)
                applyDomainValidation(detail)
            } catch (err) {
                if (cancelled) return
                // 若获取 App 详情失败（如网络问题）直接放行，由 WebView 自身处理
                console.warn(
                    '[GameWebView] fetchAppDetail failed, proceeding without domain check:',
                    err,
                )
                setLoadState('ready')
            }
        }

        void checkDomain()
        return () => {
            cancelled = true
        }
    }, [appId, uri])

    const getAppInfo = useCallback(
        async (requestAppId: string) => {
            const detail = await fetchAppDetail(await getOpenPlatformConfig(), requestAppId)
            setAppInfo(detail)
            return {
                ...detail,
                permissions: [t('web_game_oauth_perm_openid'), t('web_game_oauth_perm_privacy')],
            }
        },
        [t],
    )

    const getTransferDisplayInfo = useCallback(
        async (request: TransferAuthRequest) => {
            const displayName = appInfo?.extraInfo?.displayName
            const appName = displayName || appInfo?.name || request.appId
            const isDeposit = request.type === 'deposit'
            return {
                title: t('web_game_confirm_transfer'),
                subtitle: appName ?? t('web_game_transfer_subtitle'),
                confirmText: isDeposit ? t('xcard_confirm_recharge') : t('stonks_withdraw_confirm'),
                riskTips: isDeposit
                    ? [t('web_game_deposit_risk_1', { appName }), t('web_game_deposit_risk_2')]
                    : [t('web_game_withdraw_risk_1', { appName }), t('web_game_withdraw_risk_2')],
            }
        },
        [appInfo?.extraInfo?.displayName, appInfo?.name, t],
    )

    const { handleBridgeMessage: handleOAuthMessage, modalProps: oauthModalProps } = useOAuth({
        config: openPlatformConfig,
        getSession,
        getAppInfo,
        onCancel: onBack,
    })

    const { handleBridgeMessage: handleTransferMessage, modalProps: transferModalProps } =
        useTransferAuth({
            appInfo,
            precheckTransfer,
            confirmTransfer,
            getTransferDisplayInfo,
            theme,
        })

    const openPhotoPermissionSettings = useCallback(() => {
        Alert.alert(t('no_permission'), t('common_permission_photograph'), [
            { text: t('colisting_general_btn_cancel'), style: 'cancel' },
            {
                text: t('trade_banner_btn_go_to_settings'),
                onPress: () => {
                    void Linking.openSettings()
                },
            },
        ])
    }, [t])

    // WebView 无法真正新开标签页，window.open 需降级为当前页跳转
    const navigateInCurrentWebView = useCallback((targetUrl: string) => {
        webViewRef.current?.injectJavaScript(
            `window.location.href = ${JSON.stringify(targetUrl)}; true;`,
        )
    }, [])

    /** 统一处理 H5 外链：白名单内留在 WebView，白名单外交给系统浏览器 */
    const handleOutboundLink = useCallback(
        async (targetUrl: string, source: 'navigation' | 'new_window') => {
            const decision = resolveLinkNavigationAction(targetUrl, webAuthDomain)
            if (decision.action === 'allow') {
                // onShouldStartLoadWithRequest 已放行；window.open 需手动切址
                if (source === 'new_window') {
                    navigateInCurrentWebView(targetUrl)
                }
                return
            }

            if (decision.action === 'external') {
                const opened = await openExternalUrl(targetUrl)
                if (!opened) {
                    toast?.show({ message: t('web_game_cannot_open_page') })
                }
                return
            }

            toast?.show({
                message: t('web_game_domain_unauthorized', {
                    hostname: decision.hostname ?? '',
                }),
            })
        },
        [navigateInCurrentWebView, t, toast, webAuthDomain],
    )

    // 普通 <a> / location.href 跳转
    const onShouldStartLoadWithRequest = useCallback(
        (request: { url: string; isTopFrame?: boolean }) => {
            if (request.isTopFrame === false) {
                return true
            }

            // window.open 会先加载 about:blank，需放行
            if (request.url === 'about:blank') {
                return true
            }

            const decision = resolveLinkNavigationAction(request.url, webAuthDomain)
            if (decision.action === 'allow') {
                return true
            }

            void handleOutboundLink(request.url, 'navigation')
            return false
        },
        [handleOutboundLink, webAuthDomain],
    )

    // window.open / target="_blank"
    const onOpenWindow = useCallback(
        (event: { nativeEvent: { targetUrl: string } }) => {
            const targetUrl = event.nativeEvent.targetUrl
            if (!targetUrl) return
            void handleOutboundLink(targetUrl, 'new_window')
        },
        [handleOutboundLink],
    )

    const handleSaveImageMessage = useCallback(
        async (rawData: string) => {
            const saveMessage = parseSaveImageMessage(rawData)
            if (!saveMessage) return false

            try {
                const permission = await ensureSavePhotoPermission()
                if (permission.status === 'need_settings') {
                    openPhotoPermissionSettings()
                    return true
                }
                if (permission.status === 'denied') {
                    toast?.show({ message: t('commonall_no_permission_toast') })
                    return true
                }

                await saveBase64ImageToAlbum(saveMessage.params)
                toast?.show({
                    message: t('picture_saved__album'),
                    type: 'success',
                    duration: 2000,
                    position: 'center',
                    offset: -80,
                })
            } catch (err) {
                console.warn('[GameWebView] SAVE_IMAGE failed:', err)
                toast?.show({ message: t('commonall_error_toast') })
            }
            return true
        },
        [openPhotoPermissionSettings, t, toast],
    )

    const onMessage = useCallback(
        (event: WebViewMessageEvent) => {
            const rawData = event.nativeEvent.data

            void handleSaveImageMessage(rawData).then((handled) => {
                if (handled) return

                handleOAuthMessage(rawData, webViewRef)
                handleTransferMessage(rawData, webViewRef)
            })
        },
        [handleOAuthMessage, handleSaveImageMessage, handleTransferMessage],
    )

    const handleWebViewLoadStart = useCallback(() => {
        if (!initialLoadDone) {
            setWebLoading(true)
        }
    }, [initialLoadDone])

    const handleWebViewLoadEnd = useCallback(() => {
        setWebLoading(false)
        setInitialLoadDone(true)
    }, [])

    const handleWebViewNavigationStateChange = useCallback(
        (navState: { loading?: boolean }) => {
            if (navState.loading === false) {
                setWebLoading(false)
                setInitialLoadDone(true)
                return
            }

            if (!initialLoadDone && navState.loading) {
                setWebLoading(true)
            }
        },
        [initialLoadDone],
    )

    if (loadState === 'blocked') {
        return (
            <View style={[styles.center, { backgroundColor: themeColors.bgColor }]}>
                <Text style={styles.blockedTitle}>{t('web_game_cannot_open_page')}</Text>
                <Text style={styles.blockedMessage}>{blockMessage}</Text>
                <Text style={styles.blockedHint}>{t('web_game_auth_domain_hint')}</Text>
                {onBack ? (
                    <TouchableOpacity style={styles.backBtn} onPress={onBack}>
                        <Text style={styles.backBtnText}>{t('web_game_back')}</Text>
                    </TouchableOpacity>
                ) : null}
            </View>
        )
    }

    const showLoading = loadState === 'checking' || !containerReady || (webLoading && !initialLoadDone)

    return (
        <View
            style={styles.container}
            onLayout={() => {
                if (!containerReady) {
                    setContainerReady(true)
                }
            }}
        >
            {loadState === 'ready' && containerReady ? (
                <>
                    <WebView
                        ref={webViewRef}
                        source={{ uri, headers: webViewHeaders }}
                        style={[styles.webView, { backgroundColor: themeColors.bgColor }]}
                        containerStyle={[
                            styles.webViewContainer,
                            { backgroundColor: themeColors.bgColor },
                        ]}
                        injectedJavaScriptBeforeContentLoaded={INJECT_SCRIPT}
                        onMessage={onMessage}
                        domStorageEnabled
                        javaScriptEnabled
                        // 允许 H5 调用 window.open，由 onOpenWindow 接管
                        javaScriptCanOpenWindowsAutomatically
                        setSupportMultipleWindows
                        onShouldStartLoadWithRequest={onShouldStartLoadWithRequest}
                        onOpenWindow={onOpenWindow}
                        onLoadStart={handleWebViewLoadStart}
                        onLoadEnd={handleWebViewLoadEnd}
                        onNavigationStateChange={handleWebViewNavigationStateChange}
                    />
                </>
            ) : null}
            {showLoading ? (
                <View style={[styles.loadingOverlay, { backgroundColor: themeColors.bgColor }]}>
                    <ActivityIndicator size="large" color="#4F46E5" />
                    <Text style={styles.stateText}>{t('web_game_loading')}</Text>
                </View>
            ) : null}
            <OAuthModal {...oauthModalProps} />
            <TransferAuthModal {...transferModalProps} />
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    webViewContainer: {
        flex: 1,
    },
    webView: {
        flex: 1,
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 24,
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 24,
        zIndex: 1,
    },
    stateText: {
        marginTop: 12,
        fontSize: 14,
        color: '#999',
    },
    blockedTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#111',
        marginBottom: 12,
    },
    blockedMessage: {
        fontSize: 14,
        color: '#666',
        textAlign: 'center',
        marginBottom: 8,
    },
    blockedHint: {
        fontSize: 12,
        color: '#999',
        textAlign: 'center',
        lineHeight: 18,
        marginBottom: 20,
    },
    backBtn: {
        paddingHorizontal: 24,
        paddingVertical: 10,
        borderRadius: 8,
        backgroundColor: '#4F46E5',
    },
    backBtnText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
})
