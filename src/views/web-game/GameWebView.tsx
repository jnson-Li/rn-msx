/**
 * GameWebView — 小游戏 H5 容器
 *
 * 通过 JSBridge 串联 OAuth 授权与资金划转授权流程。
 * - OAuth 直连开放平台 /oauth/authorize
 * - 资金划转走开放平台 native precheck/confirm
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
import { INJECT_SCRIPT, parseBridgeMessage } from './sdk/OAuthBridge'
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

const BASE_API_URL = (process.env.EXPO_PUBLIC_VITE_API_PATH ?? '').replace(/\/+$/, '')

const OPEN_PLATFORM_CONFIG: OpenPlatformConfig = {
    baseUrl: `${BASE_API_URL}/open-api`,
    authorizePath: '/oauth/authorize',
    appDetailPath: '/apps',
    privacyAgreementPath: '/apps',
    nativeTransferPrecheckPath: '/transfer/native/precheck',
    nativeTransferConfirmPath: '/transfer/native/confirm',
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
        { config: OPEN_PLATFORM_CONFIG, getSession },
        request,
    )
}

async function confirmTransfer(
    request: TransferAuthRequest,
    verificationCode?: string,
): Promise<TransferAuthResult> {
    return confirmTransferViaOpenPlatform(
        { config: OPEN_PLATFORM_CONFIG, getSession },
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
    const [loadState, setLoadState] = useState<LoadState>('checking')
    const [blockError, setBlockError] = useState<DomainBlockError | null>(null)
    const [appInfo, setAppInfo] = useState<AppDisplayInfo | null>(null)
    const [containerReady, setContainerReady] = useState(false)
    const [webLoading, setWebLoading] = useState(true)

    const blockMessage = useMemo(() => {
        if (!blockError) return ''
        if (blockError.code === 'invalid_url') {
            return t('web_game_invalid_url')
        }
        return t('web_game_domain_unauthorized', { hostname: blockError.hostname ?? '' })
    }, [blockError, t])

    useEffect(() => {
        let cancelled = false

        async function checkDomain() {
            setLoadState('checking')
            setBlockError(null)

            try {
                const detail = await fetchAppDetail(OPEN_PLATFORM_CONFIG, appId)
                if (cancelled) return
                setAppInfo(detail)

                const check = validateUrlAgainstWebAuthDomain(
                    uri,
                    getWebAuthDomain(detail.extraInfo),
                )
                if (!check.ok) {
                    setBlockError({ code: check.code, hostname: check.hostname })
                    setLoadState('blocked')
                    return
                }

                setLoadState('ready')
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
            const detail = await fetchAppDetail(OPEN_PLATFORM_CONFIG, requestAppId)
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
        config: OPEN_PLATFORM_CONFIG,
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

                const bridgeMessage = parseBridgeMessage(rawData)

                console.log('[GameWebView] WebView onMessage raw data:', rawData)

                if (!bridgeMessage) {
                    console.log('[GameWebView] ignored non-bridge message:', rawData)
                }

                if (bridgeMessage?.type === 'requestTransferAuth') {
                    console.log('[GameWebView] received transfer bridge message:', {
                        type: bridgeMessage.payload.type,
                        appId: bridgeMessage.payload.appId,
                        openId: bridgeMessage.payload.openId,
                        outOrderNo: bridgeMessage.payload.outOrderNo,
                        amount: bridgeMessage.payload.amount,
                        asset: bridgeMessage.payload.asset,
                    })
                }

                handleOAuthMessage(rawData, webViewRef)
                handleTransferMessage(rawData, webViewRef)

                if (bridgeMessage?.type === 'requestTransferAuth') {
                    console.log('[GameWebView] transfer bridge message dispatched:', {
                        outOrderNo: bridgeMessage.payload.outOrderNo,
                    })
                }
            })
        },
        [handleOAuthMessage, handleSaveImageMessage, handleTransferMessage],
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

    const showLoading = loadState === 'checking' || !containerReady || webLoading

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
                        source={{ uri }}
                        style={[styles.webView, { backgroundColor: themeColors.bgColor }]}
                        containerStyle={[
                            styles.webViewContainer,
                            { backgroundColor: themeColors.bgColor },
                        ]}
                        injectedJavaScriptBeforeContentLoaded={INJECT_SCRIPT}
                        onMessage={onMessage}
                        domStorageEnabled
                        javaScriptEnabled
                        onLoadStart={() => setWebLoading(true)}
                        onLoadEnd={() => setWebLoading(false)}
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
