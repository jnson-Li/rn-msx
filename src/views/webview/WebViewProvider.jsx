import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
    View,
    StyleSheet,
    Text,
    Pressable,
    Platform,
    ActivityIndicator,
    PanResponder,
    Modal,
    ScrollView,
} from 'react-native'
import { WebView } from 'react-native-webview'
import * as Linking from 'expo-linking'
import Constants from 'expo-constants'
import * as Application from 'expo-application'
import { useTranslation } from 'react-i18next'
import WebViewManager from './WebViewManager'
import {
    collectFirstPartyHosts,
    getCalendarBridgeAttachScript,
    getInjectScript,
    isGoogleFormUrl,
} from './inject'
import { useSelector } from 'react-redux'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { syncToken, syncWebViewInsets } from './sync'
import { jsTheme } from '@/theme/jstheme'
import {
    getScaledTabBarBaseHeight,
    getScaledTabBarProtrusionHeight,
} from '@/navigation/tab-bar-constants'
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight'
import { getAppUserAgent, isAndroidXiaomiOrOnePlusWebViewKeyboardPad } from '@/utils/device-info'
import { getWebViewHeaders } from '@/utils/webview-header-hook'
import { emitter } from '@/utils/bus'
import { getActiveWebViewBaseURL } from '@/api/api-domain-selector'
import navigation, { navigationRef } from '@/navigation/navigation'
import * as MediaLibrary from 'expo-media-library'
import * as FileSystemLegacy from 'expo-file-system/legacy'
import * as Clipboard from 'expo-clipboard'
import { useToast } from '@/hooks/useToast.jsx'
import { addCalendarEvent } from '@/utils/addCalendarEvent'

export const webviewControl = {
    show: () => {},
    hide: () => {},
    reload: () => {},
    goBack: () => false,
    canGoBack: () => false,
    setAppearanceTheme: (_theme) => {},
    setTabBarHeight: (h) => {},
    setInsetsTop: (h) => {},
    setInseTsBottom: (h) => {},
    setWebPath: (k) => {},
    setWebUri: (uri) => {},
    preload: (k) => {},
}

const CUSTOM_WEBVIEW_KEY = '__custom__'
/** 任意 loading 的硬兜底，防止 onLoad* 丢失后一直转圈 */
const WEBVIEW_LOADING_WATCHDOG_MS = 10000
/** 同 URL soft-reopen 窗口：此期间若误触发 onLoadStart，用短超时清掉 */
const SOFT_REOPEN_WINDOW_MS = 2500
const SOFT_REOPEN_LOADING_CAP_MS = 400
const WEBVIEW_CACHE_VERSION_KEY = '__msx_webview_http_cache_version__'
// WebView 调试日志只允许在 Metro Debug 开发模式开启，发布包不保留调试输出。
const isWebViewDebugEnabled = __DEV__
const DEBUG_FIELD_LABELS = {
    versionChanged: '版本发生变化',
    accountChanged: '账号发生变化',
    httpCacheCleared: 'HTTP缓存已清理',
    localStorageCleared: '本地存储已清理',
    sessionStorageCleared: '会话存储已清理',
    hasAccountKey: '存在账号标识',
}
const CONTRACT_TAB_MESSAGE_PARAMS = {
    cryptoSpot: {
        mode: 'cryptoSpot',
        symbol: 'MSX',
    },
    spot: {
        mode: 'spot',
    },
    rwaContract: {
        mode: 'rwaContract',
    },
    cryptoContract: {
        mode: 'cryptoContract',
    },
}

const parseWebViewMessage = (raw) => {
    try {
        const data = JSON.parse(raw || '{}')
        return data && typeof data === 'object' ? data : {}
    } catch (error) {
        console.warn('H5 message parse failed:', error, raw)
        return null
    }
}

const openExternalBrowser = async (url) => {
    const targetUrl = typeof url === 'string' ? url.trim() : ''
    if (!targetUrl) return

    try {
        const canOpen = await Linking.canOpenURL(targetUrl)
        if (canOpen) {
            await Linking.openURL(targetUrl)
        }
    } catch (error) {
        console.warn('[WebViewProvider] open external browser failed:', error, targetUrl)
    }
}

export default function WebViewProvider({ children }) {
    const { t } = useTranslation()
    const ref = useRef(null)
    const [token, setToken] = useState(null)
    const [webKey, setWebKey] = useState('xcard') // 'xcard' | 'globalTransfer'
    const [customWebUri, setCustomWebUri] = useState('')
    const [webApi, setWebApi] = useState('')
    const [loadError, setLoadError] = useState(false)
    const [retrying, setRetrying] = useState(false)
    const [webLoading, setWebLoading] = useState(false)
    const [appearanceTheme, setAppearanceTheme] = useState(null)
    const theme = useSelector((state) => state.user.theme)
    const language = useSelector((state) => state.user.language)
    const isLoggedIn = useSelector((state) => state.user.isLoggedIn)
    const userInfo = useSelector((state) => state.user.userInfo)
    const keyboardHeight = useKeyboardHeight()

    const accountId = userInfo?.id
    // 已登录但真实 accountId 尚未就绪时，占位为 'guest'（不产生空串），
    // 让 WebView key 在「未登录 -> 已登录待 id -> 真实 id」期间尽量稳定，
    // 避免 key 连续变化导致 WebView 被重复销毁/创建；真实 id 到位后再 remount 完成账号隔离。
    const accountKey = isLoggedIn ? String(accountId ?? '').trim() || 'guest' : 'guest'

    const effectiveTheme = appearanceTheme === 'dark' ? 'dark' : theme === 'dark' ? 'dark' : 'light'
    const palette = useMemo(() => jsTheme[effectiveTheme], [effectiveTheme])

    const [visible, setVisible] = useState(false)
    const [tabBarHeight, setTabBarHeight] = useState(0)
    const [insetsTop, setInsetsTop] = useState(0)
    const [insetsBottom, setInsetsBottom] = useState(0)
    const canGoBackRef = useRef(false)
    const loadErrorRef = useRef(false)
    const customWebUriRef = useRef('')
    const loadingWatchdogRef = useRef(null)
    const softReopenUntilRef = useRef(0)
    const cacheVersionCheckRef = useRef(false)
    const previousAccountKeyRef = useRef(null)
    const debugLogsRef = useRef([])
    const [debugLogs, setDebugLogs] = useState([])
    const [debugVisible, setDebugVisible] = useState(false)
    const toast = useToast()
    // token 初始为 null（尚未从 storage 读取），读取后为 '' (未登录) 或真实值 (已登录)。
    // 用 token !== null 作为「token 已就绪」信号：未登录(need_login=0 的公开页)也能加载，
    // 同时保证已登录用户等 token 就绪后再挂载 WebView，避免注入脚本缺失 token。
    // WebView 是否挂载只取决于地址和 token 是否读取完成，不依赖用户信息接口时序。
    // accountId 仅用于账号隔离标识，避免用户信息加载延迟导致 WebView 被意外卸载。
    const shouldLoadWebView = Boolean(webApi) && token !== null

    customWebUriRef.current = customWebUri

    const clearLoadingWatchdog = useCallback(() => {
        if (loadingWatchdogRef.current == null) return
        clearTimeout(loadingWatchdogRef.current)
        loadingWatchdogRef.current = null
    }, [])

    const clearWebLoading = useCallback(() => {
        clearLoadingWatchdog()
        setWebLoading(false)
    }, [clearLoadingWatchdog])

    const beginWebLoading = useCallback(
        (timeoutMs = WEBVIEW_LOADING_WATCHDOG_MS, { failOnTimeout = false } = {}) => {
            setWebLoading(true)
            clearLoadingWatchdog()
            loadingWatchdogRef.current = setTimeout(() => {
                loadingWatchdogRef.current = null
                if (loadErrorRef.current) return
                if (failOnTimeout) {
                    loadErrorRef.current = true
                    setLoadError(true)
                    setRetrying(false)
                    setWebLoading(false)
                    return
                }
                setWebLoading(false)
            }, timeoutMs)
        },
        [clearLoadingWatchdog],
    )

    const markLoadFailed = useCallback(() => {
        clearLoadingWatchdog()
        softReopenUntilRef.current = 0
        loadErrorRef.current = true
        setLoadError(true)
        setRetrying(false)
        setWebLoading(false)
    }, [clearLoadingWatchdog])

    useEffect(() => () => clearLoadingWatchdog(), [clearLoadingWatchdog])

    const handleEdgeSwipeBack = useCallback(() => {
        if (webviewControl.canGoBack()) {
            webviewControl.goBack()
            return
        }

        navigationRef.goBack()
    }, [])

    const handleWebViewRef = useCallback((node) => {
        ref.current = node
        WebViewManager.setRef(node)
    }, [])

    const logWebViewState = useCallback((label, extra = {}) => {
        if (!isWebViewDebugEnabled) return

        const safeExtra = Object.entries(extra || {}).reduce((result, [key, value]) => {
            if (/token|cookie|authorization/i.test(key)) {
                result[key] = value ? '[已设置]' : '[未设置]'
            } else if (key === 'accountKey') {
                const account = String(value || '')
                result[key] = account ? `***${account.slice(-4)}` : ''
            } else {
                result[key] = value
            }
            return result
        }, {})
        const entry = {
            time: new Date().toLocaleTimeString(),
            label,
            extra: safeExtra,
        }
        const nextLogs = [...debugLogsRef.current, entry].slice(-200)
        debugLogsRef.current = nextLogs
        setDebugLogs(nextLogs)
        // 发布上线期间临时关闭控制台输出；需要排查 WebView 问题时取消下一行注释。
        // console.log(`[WebViewDebug] ${label}`, safeExtra)
    }, [])

    const clearDebugLogs = useCallback(() => {
        debugLogsRef.current = []
        setDebugLogs([])
    }, [])

    const getDebugLogText = useCallback(
        () =>
            debugLogs
                .map((item) => {
                    const extra = formatDebugExtra(item.extra)
                    return `${item.time} ${item.label}${extra ? `\n  ${extra}` : ''}`
                })
                .join('\n'),
        [debugLogs],
    )

    const copyDebugLogs = useCallback(async () => {
        await Clipboard.setStringAsync(getDebugLogText())
        toast.show({ message: 'WebView 日志已复制', type: 'success' })
    }, [getDebugLogText, toast])

    const formatDebugExtra = (extra) => {
        const entries = Object.entries(extra || {})
        if (!entries.length) return ''
        return entries
            .map(
                ([key, value]) =>
                    `${DEBUG_FIELD_LABELS[key] || key}=${typeof value === 'string' ? value : JSON.stringify(value)}`,
            )
            .join('  ')
    }

    useEffect(() => {
        const handleExternalWebViewDebug = ({ label, extra }) => {
            logWebViewState(label, extra)
        }

        emitter.on('WEBVIEW_DEBUG', handleExternalWebViewDebug)
        return () => emitter.off('WEBVIEW_DEBUG', handleExternalWebViewDebug)
    }, [logWebViewState])

    useEffect(() => {
        if (!visible) setDebugVisible(false)
    }, [visible])

    const appUserAgent = useMemo(() => getAppUserAgent(), [])

    const webViewHeaders = useMemo(() => getWebViewHeaders(), [])

    const firstPartyHosts = useMemo(() => collectFirstPartyHosts(webApi), [webApi])

    const injectedJavaScriptBeforeContentLoaded = useMemo(
        () =>
            getInjectScript({
                token: token ?? '',
                theme: effectiveTheme,
                language,
                url: webKey,
                userAgent: appUserAgent,
                headers: webViewHeaders,
                allowedHosts: firstPartyHosts,
            }),
        [token, effectiveTheme, language, webKey, appUserAgent, webViewHeaders, firstPartyHosts],
    )

    useEffect(() => {
        let cancelled = false

        getActiveWebViewBaseURL()
            .then((baseURL) => {
                logWebViewState('resolved baseURL', { baseURL })
                if (!cancelled && baseURL) {
                    setWebApi(baseURL)
                }
            })
            .catch((error) => {
                console.warn('[WebViewProvider] resolve webview api failed:', error)
            })

        return () => {
            cancelled = true
        }
    }, [logWebViewState])

    // 登录/登出后：先读到真实 token，再同步给 H5。
    // 旧逻辑在 isLoggedIn=true 时立刻 reload，此时 RN 侧 token 往往还是 ''，
    // injectedJavaScriptBeforeContentLoaded 会带着空 token 跑完；之后 setToken 也不会
    // 自动重挂 WebView，H5 就会一直按未登录态判断。
    useEffect(() => {
        let cancelled = false

        const syncTokenFromStorage = async () => {
            const storedToken = await AsyncStorage.getItem('token')
            if (cancelled) return

            const nextToken = storedToken || ''
            setToken(nextToken)
            // 已挂载页面不会重跑 beforeContentLoaded，主动写入 localStorage 并派发 APP_TOKEN_CHANGE
            syncToken(nextToken)
        }

        syncTokenFromStorage()

        return () => {
            cancelled = true
        }
    }, [isLoggedIn])

    useEffect(() => {
        if (!shouldLoadWebView || !ref.current || cacheVersionCheckRef.current) return

        const appVersion =
            Application.nativeApplicationVersion || Constants.expoConfig?.version || ''
        const buildNumber =
            Application.nativeBuildVersion ||
            Constants.expoConfig?.ios?.buildNumber ||
            Constants.expoConfig?.android?.versionCode ||
            ''
        const currentCacheVersion = `${appVersion}-${buildNumber}`
        if (!currentCacheVersion || currentCacheVersion === '-') return

        cacheVersionCheckRef.current = true

        const clearCacheOnceAfterUpgrade = async () => {
            try {
                const previousCacheVersion = await AsyncStorage.getItem(WEBVIEW_CACHE_VERSION_KEY)
                const versionChanged = previousCacheVersion !== currentCacheVersion

                logWebViewState(
                    versionChanged ? '网页存储状态变化' : 'App 版本检查',
                    versionChanged
                        ? {
                              versionChanged: true,
                              accountChanged: false,
                              httpCacheCleared: true,
                              localStorageCleared: false,
                              sessionStorageCleared: false,
                          }
                        : { versionChanged: false },
                )

                if (!versionChanged) return

                // 只清理 HTTP 资源缓存，不触碰 localStorage/sessionStorage/Cookie/IndexedDB。
                ref.current?.clearCache?.(false)
                await AsyncStorage.setItem(WEBVIEW_CACHE_VERSION_KEY, currentCacheVersion)
                logWebViewState('App 版本变化，已清理 WebView HTTP 缓存', {
                    previousCacheVersion,
                    currentCacheVersion,
                })
                ref.current?.reload?.()
            } catch (error) {
                cacheVersionCheckRef.current = false
                console.warn(
                    '[WebViewProvider] clear WebView cache after app upgrade failed:',
                    error,
                )
            }
        }

        void clearCacheOnceAfterUpgrade()
    }, [logWebViewState, shouldLoadWebView])

    useEffect(() => {
        if (!isLoggedIn || !accountKey) return

        const previousAccountKey = previousAccountKeyRef.current
        const accountChanged = previousAccountKey != null && previousAccountKey !== accountKey

        logWebViewState('网页存储状态变化', {
            accountChanged,
            accountKey,
        })
        previousAccountKeyRef.current = accountKey
    }, [accountKey, isLoggedIn, logWebViewState])

    useEffect(() => {
        loadErrorRef.current = false
        setLoadError(false)
        setRetrying(false)
        if (token) beginWebLoading()
    }, [beginWebLoading, token, webApi])

    const webSources = useMemo(() => {
        const normalizedWebApi = webApi ? `${webApi.replace(/\/+$/, '')}/` : ''

        return {
            xcard: { uri: `${normalizedWebApi}#xcard`, headers: webViewHeaders },
            globalTransfer: {
                uri: `${normalizedWebApi}#global-transfer`,
                headers: webViewHeaders,
            },
        }
    }, [webApi, webViewHeaders])
    const webSource =
        webKey === CUSTOM_WEBVIEW_KEY && customWebUri
            ? { uri: customWebUri, headers: webViewHeaders }
            : (webSources[webKey] ?? webSources.xcard)

    const handleWebViewError = useCallback(
        (event) => {
            const nativeEvent = event?.nativeEvent ?? {}
            logWebViewState('onError', {
                uri: nativeEvent.url ?? webSource?.uri,
                code: nativeEvent.code,
                description: nativeEvent.description,
                domain: nativeEvent.domain,
            })
            logWebViewState('网页加载结果', {
                result: '失败',
                reason: nativeEvent.description || 'WebView 加载错误',
                code: nativeEvent.code,
                domain: nativeEvent.domain,
                uri: nativeEvent.url ?? webSource?.uri,
            })
            WebViewManager.invalidate()
            markLoadFailed()
        },
        [logWebViewState, markLoadFailed, webSource?.uri],
    )

    const handleHttpError = useCallback(
        (event) => {
            const nativeEvent = event?.nativeEvent ?? {}
            const code = nativeEvent.statusCode
            logWebViewState('onHttpError', {
                uri: nativeEvent.url ?? webSource?.uri,
                statusCode: code,
                description: nativeEvent.description,
            })
            if (code == null || code >= 400) {
                logWebViewState('网页加载结果', {
                    result: '失败',
                    reason: nativeEvent.description || `HTTP ${code ?? '未知状态码'}`,
                    statusCode: code,
                    uri: nativeEvent.url ?? webSource?.uri,
                })
                WebViewManager.invalidate()
                markLoadFailed()
            }
        },
        [logWebViewState, markLoadFailed, webSource?.uri],
    )

    const renderWebViewError = useCallback(
        (errorDomain, errorCode, errorDesc) => {
            logWebViewState('renderError', {
                uri: webSource?.uri,
                domain: errorDomain,
                code: errorCode,
                description: errorDesc,
            })
            setTimeout(() => {
                markLoadFailed()
            }, 0)
            return <View style={{ flex: 1, backgroundColor: palette.bgColor }} />
        },
        [logWebViewState, markLoadFailed, palette.bgColor, webSource?.uri],
    )

    const handleLoadStart = useCallback(
        (event) => {
            logWebViewState('onLoadStart', {
                uri: event?.nativeEvent?.url ?? webSource?.uri,
            })
            // soft-reopen 同 URL 时，replace 可能只触发 start 不触发 end；用短超时盖住，避免一直转圈
            if (Date.now() < softReopenUntilRef.current) {
                beginWebLoading(SOFT_REOPEN_LOADING_CAP_MS)
                return
            }
            beginWebLoading(WEBVIEW_LOADING_WATCHDOG_MS, { failOnTimeout: true })
        },
        [beginWebLoading, logWebViewState, webSource?.uri],
    )

    const attachCalendarBridge = useCallback(() => {
        ref.current?.injectJavaScript?.(getCalendarBridgeAttachScript())
    }, [])

    const handleLoadEnd = useCallback(
        (event) => {
            logWebViewState('onLoadEnd', {
                uri: event?.nativeEvent?.url ?? webSource?.uri,
            })
            setRetrying(false)
            if (!loadErrorRef.current) {
                clearWebLoading()
            }
            attachCalendarBridge()
        },
        [attachCalendarBridge, clearWebLoading, logWebViewState, webSource?.uri],
    )

    const handleLoad = useCallback(
        (event) => {
            logWebViewState('onLoad', {
                uri: event?.nativeEvent?.url ?? webSource?.uri,
            })
            loadErrorRef.current = false
            setLoadError(false)
            setRetrying(false)
            logWebViewState('网页加载结果', {
                result: '成功',
                uri: event?.nativeEvent?.url ?? webSource?.uri,
            })
            clearWebLoading()
            attachCalendarBridge()
        },
        [attachCalendarBridge, clearWebLoading, logWebViewState, webSource?.uri],
    )

    const navigateToContractTab = useCallback((params) => {
        navigationRef.navigate('BottomTabs', {
            screen: 'ContractPage',
            params,
        })
    }, [])

    async function saveBase64ImageToAlbum({ dataUrl, fileName = 'share-image.png' }) {
        const permission = await MediaLibrary.requestPermissionsAsync(true)
        if (!permission.granted) {
            toast.show({
                message: t('common_permission_photograph'),
            })
            return
        }

        const base64 = dataUrl.replace(/^data:image\/\w+;base64,/, '')

        const fileUri = FileSystemLegacy.cacheDirectory + fileName

        await FileSystemLegacy.writeAsStringAsync(fileUri, base64, {
            encoding: FileSystemLegacy.EncodingType.Base64,
        })

        await MediaLibrary.saveToLibraryAsync(fileUri)

        toast.show({
            message: t('picture_saved__album'),
            type: 'success',
        })
    }

    const notifyCalendarEventResult = useCallback((result) => {
        WebViewManager.inject(`
            try {
                window.dispatchEvent(new CustomEvent('ADD_CALENDAR_EVENT_RESULT', {
                    detail: ${JSON.stringify(result)}
                }));
            } catch (e) {}
            true;
        `)
    }, [])

    const handleAddCalendarEvent = useCallback(
        async (payload) => {
            console.log('[WebViewProvider] ADD_CALENDAR_EVENT', payload)
            try {
                const result = await addCalendarEvent(payload)
                notifyCalendarEventResult({ ok: true })
                if (result?.openedSystemCalendar) {
                    return
                }
                toast.show({
                    message: t('calendar_event_added'),
                    type: 'success',
                })
            } catch (error) {
                const reason = error?.code || 'unknown'
                notifyCalendarEventResult({ ok: false, reason })
                console.warn('[WebViewProvider] add calendar event failed:', error)

                if (reason === 'invalid') {
                    toast.show({ message: t('calendar_event_invalid') })
                    return
                }
                if (reason === 'denied') {
                    toast.show({ message: t('calendar_event_permission_denied') })
                    return
                }
                if (reason === 'need_settings') {
                    toast.show({ message: t('calendar_event_permission_settings') })
                    return
                }
                if (reason === 'no_calendar') {
                    toast.show({ message: t('calendar_event_no_calendar') })
                    return
                }
                if (reason === 'unavailable') {
                    toast.show({ message: t('calendar_event_unavailable') })
                    return
                }
                toast.show({ message: t('calendar_event_failed') })
            }
        },
        [notifyCalendarEventResult, t, toast],
    )

    const openGoogleFormInExternalWeb = useCallback((url) => {
        if (!isGoogleFormUrl(url)) return false

        webviewControl.hide()
        navigation.navigate('ExternalWebPage', { webUrl: url })
        return true
    }, [])

    const handleShouldStartLoadWithRequest = useCallback(
        (request) => {
            const url = request?.url || ''
            if (request?.isTopFrame === false) return true
            if (!isGoogleFormUrl(url)) return true

            logWebViewState('intercept google form', { url })
            return !openGoogleFormInExternalWeb(url)
        },
        [logWebViewState, openGoogleFormInExternalWeb],
    )

    const handleWebViewMessage = useCallback(
        (event) => {
            const raw = event?.nativeEvent?.data
            const data = parseWebViewMessage(raw)

            if (!data?.type) return

            const contractTabParams = CONTRACT_TAB_MESSAGE_PARAMS[data.type]
            if (contractTabParams) {
                navigateToContractTab(contractTabParams)
                return
            }

            switch (data.type) {
                case 'NAVIGATE':
                    emitter.emit('NAVIGATE', data.payload)
                    break
                case 'OPEN_EXTERNAL_BROWSER':
                    void openExternalBrowser(data.payload?.url)
                    break
                case 'GO_BACK':
                    if (webviewControl.canGoBack()) {
                        webviewControl.goBack()
                    } else {
                        emitter.emit('GO_BACK')
                    }
                    break
                case 'INJECTION_COMPLETE':
                    logWebViewState('INJECTION_COMPLETE', data.payload)
                    WebViewManager.markReady()
                    break

                case 'WEBVIEW_STORAGE_STATE':
                    logWebViewState('网页存储状态变化', data.payload)
                    break

                case 'WEBVIEW_STORAGE_RESET_ERROR':
                    logWebViewState('网页存储清理异常', data.payload)
                    break

                case 'INJECTION_ERROR':
                    logWebViewState('INJECTION_ERROR', data.payload)
                    break

                case 'SAVE_IMAGE':
                    void saveBase64ImageToAlbum(data.params).catch((error) => {
                        console.warn('[WebViewProvider] save image failed:', error)
                    })
                    break

                case 'ADD_CALENDAR_EVENT':
                    void handleAddCalendarEvent(data.payload ?? data.params)
                    break

                default:
                    logWebViewState('unhandled message', data)
                    break
            }
        },
        [handleAddCalendarEvent, logWebViewState, navigateToContractTab],
    )

    const handleRetry = useCallback(() => {
        logWebViewState('retry', { uri: webSource?.uri })
        loadErrorRef.current = false
        WebViewManager.invalidate()
        setLoadError(false)
        setRetrying(true)
        ref.current?.reload?.()
    }, [logWebViewState, webSource?.uri])

    const renderLoadFailedPanel = () => (
        <>
            <Text style={[styles.overlayMessage, { color: palette.colorText }]}>
                {t('webview_xcard_load_failed')}
            </Text>
            <Pressable
                onPress={handleRetry}
                style={[styles.retryBtn, { backgroundColor: palette.btnBgColor }]}
            >
                <Text
                    style={[
                        styles.retryBtnText,
                        {
                            color: effectiveTheme === 'dark' ? '#000000' : '#ffffff',
                        },
                    ]}
                >
                    {t('webview_xcard_tap_refresh')}
                </Text>
            </Pressable>
        </>
    )

    useEffect(() => {
        logWebViewState('source changed', {
            webKey,
            webApi,
            uri: webSource?.uri,
            hasToken: Boolean(token),
            accountKey,
            shouldLoadWebView,
        })
    }, [accountKey, logWebViewState, shouldLoadWebView, token, webApi, webKey, webSource?.uri])

    useEffect(() => {
        if (ref.current) {
            WebViewManager.setRef(ref.current)
        }

        webviewControl.show = () => setVisible(true)
        webviewControl.hide = () => {
            softReopenUntilRef.current = 0
            canGoBackRef.current = false
            clearWebLoading()
            setVisible(false)
        }
        webviewControl.reload = () => {
            logWebViewState('control.reload', { uri: webSource?.uri })
            softReopenUntilRef.current = 0
            loadErrorRef.current = false
            WebViewManager.invalidate()
            setLoadError(false)
            setRetrying(false)
            beginWebLoading()
            ref.current?.reload?.()
        }
        webviewControl.goBack = () => {
            if (!visible || !canGoBackRef.current) {
                return false
            }

            logWebViewState('control.goBack', { uri: webSource?.uri })
            ref.current?.goBack?.()
            return true
        }
        webviewControl.canGoBack = () => visible && canGoBackRef.current
        webviewControl.setAppearanceTheme = (nextTheme) => {
            setAppearanceTheme(nextTheme === 'dark' ? 'dark' : null)
        }
        webviewControl.setWebPath = (key) => {
            logWebViewState('control.setWebPath', { key })
            const isSameWebPath = key === webKey && !customWebUriRef.current
            const shouldReload = isSameWebPath && (loadErrorRef.current || loadError)

            if (!isSameWebPath) {
                WebViewManager.invalidate()
            }

            softReopenUntilRef.current = 0
            loadErrorRef.current = false
            setLoadError(false)
            setRetrying(false)
            canGoBackRef.current = false
            customWebUriRef.current = ''
            setCustomWebUri('')
            setWebKey(key)

            if (shouldReload) {
                beginWebLoading(WEBVIEW_LOADING_WATCHDOG_MS, { failOnTimeout: true })
                ref.current?.reload?.()
            }
        }
        webviewControl.setWebUri = (uri) => {
            logWebViewState('control.setWebUri', { uri })
            const nextUri = uri || ''
            const wasLoadFailed = loadErrorRef.current
            const isSameCustomUri =
                Boolean(nextUri) && nextUri === customWebUriRef.current && !wasLoadFailed

            loadErrorRef.current = false
            setLoadError(false)
            setRetrying(false)
            canGoBackRef.current = false

            // 注意：不要依赖 ref.current。快速进出时 ref 可能暂为空，
            // 若误判成「换 URL」会 setWebLoading(true) 但 key 不变 → 永不 onLoad → 卡死。
            if (isSameCustomUri) {
                softReopenUntilRef.current = Date.now() + SOFT_REOPEN_WINDOW_MS
                clearWebLoading()
                // 已挂载则 reset SPA 入口；未挂载则等下一次正常 load，soft-reopen 窗口会兜底
                ref.current?.injectJavaScript?.(`
                    window.location.replace(${JSON.stringify(nextUri)});
                    true;
                `)
                return
            }

            softReopenUntilRef.current = 0
            // 换 URL 会 remount WKWebView：先盖住原生白屏；看门狗防止 onLoad* 丢失。
            WebViewManager.invalidate()
            beginWebLoading(WEBVIEW_LOADING_WATCHDOG_MS, { failOnTimeout: true })
            customWebUriRef.current = nextUri
            setCustomWebUri(nextUri)
            setWebKey(CUSTOM_WEBVIEW_KEY)
        }
        webviewControl.preload = (key) => {
            if (visible) return

            logWebViewState('control.preload', { key })
            softReopenUntilRef.current = 0
            loadErrorRef.current = false
            setLoadError(false)
            setRetrying(false)
            canGoBackRef.current = false
            WebViewManager.invalidate()
            customWebUriRef.current = ''
            setCustomWebUri('')
            setWebKey(key)
        }
        webviewControl.setTabBarHeight = (h) => setTabBarHeight(h)
        webviewControl.setInsetsTop = (h) => setInsetsTop(h)
        webviewControl.setInseTsBottom = (h) => setInsetsBottom(h)
    }, [beginWebLoading, clearWebLoading, loadError, logWebViewState, visible, webSource?.uri])

    const effectiveTabBarHeight =
        tabBarHeight > 0 ? tabBarHeight : getScaledTabBarBaseHeight() + insetsBottom
    const webviewBottomOffset = effectiveTabBarHeight + getScaledTabBarProtrusionHeight()
    /** 仅小米系/一加 Android + WebView 展示时抬高底部（该类机型易挡 H5 弹窗输入） */
    const keyboardBottomPad =
        visible && isAndroidXiaomiOrOnePlusWebViewKeyboardPad() ? keyboardHeight : 0
    // const webviewLayoutBottom = webviewBottomOffset + insetsBottom
    const webviewLayoutBottom = webviewBottomOffset

    useEffect(() => {
        syncWebViewInsets({
            top: insetsTop,
            bottom: insetsBottom,
            layoutBottom: webviewLayoutBottom,
        })
    }, [insetsTop, insetsBottom, webviewLayoutBottom])

    const obscuringWebView = loadError || retrying || webLoading
    const edgeBackPanResponder = useMemo(
        () =>
            PanResponder.create({
                onMoveShouldSetPanResponder: (_, gestureState) => {
                    if (!visible || obscuringWebView) return false

                    const absDx = Math.abs(gestureState.dx)
                    const absDy = Math.abs(gestureState.dy)

                    return gestureState.dx > 8 && absDx > absDy
                },
                onPanResponderRelease: (_, gestureState) => {
                    if (gestureState.dx > 60 && gestureState.vx >= 0) {
                        handleEdgeSwipeBack()
                    }
                },
            }),
        [handleEdgeSwipeBack, obscuringWebView, visible],
    )

    useEffect(() => {
        logWebViewState('visibility/loading state', {
            visible,
            webKey,
            uri: webSource?.uri,
            shouldLoadWebView,
            accountKey,
            loadError,
            retrying,
            webLoading,
        })
    }, [
        loadError,
        logWebViewState,
        accountKey,
        retrying,
        shouldLoadWebView,
        visible,
        webKey,
        webLoading,
        webSource?.uri,
    ])

    return (
        <View style={{ flex: 1 }}>
            <View style={{ flex: 1 }}>{children}</View>

            <View
                pointerEvents={visible ? 'auto' : 'none'}
                style={[
                    styles.webviewContainer,
                    Platform.OS === 'android' && styles.webviewClip,
                    {
                        top: insetsTop,
                        bottom:
                            webKey === 'xcard'
                                ? webviewBottomOffset + keyboardBottomPad
                                : insetsBottom + keyboardBottomPad,
                    },
                    visible ? styles.show : styles.hide,
                ]}
            >
                {shouldLoadWebView && (
                    <View className="flex-1" collapsable={false}>
                        <WebView
                            key={`webview-${webKey}-${webApi}-${token ? 'auth' : 'guest'}-${accountKey}-${webKey === CUSTOM_WEBVIEW_KEY ? customWebUri : 'base'}`}
                            ref={handleWebViewRef}
                            source={webSource}
                            userAgent={appUserAgent}
                            style={[
                                { flex: 1, backgroundColor: palette.bgColor },
                                obscuringWebView && { opacity: 0 },
                            ]}
                            pointerEvents={obscuringWebView ? 'none' : 'auto'}
                            javaScriptEnabled
                            domStorageEnabled
                            // 允许 WebView 使用 HTTP 缓存；资源是否更新由 HTML 的缓存校验、
                            // JS/CSS 文件 hash 和服务端 Cache-Control/ETag 策略决定。
                            cacheEnabled
                            injectedJavaScriptBeforeContentLoaded={
                                injectedJavaScriptBeforeContentLoaded
                            }
                            onError={handleWebViewError}
                            renderError={renderWebViewError}
                            onHttpError={handleHttpError}
                            onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
                            onLoadStart={handleLoadStart}
                            onLoad={handleLoad}
                            onLoadEnd={handleLoadEnd}
                            onNavigationStateChange={(navState) => {
                                canGoBackRef.current = Boolean(navState?.canGoBack)
                                logWebViewState('onNavigationStateChange', {
                                    url: navState?.url,
                                    title: navState?.title,
                                    loading: navState?.loading,
                                    canGoBack: navState?.canGoBack,
                                })
                            }}
                            onRenderProcessGone={
                                Platform.OS === 'android'
                                    ? (e) => {
                                          logWebViewState('onRenderProcessGone', {
                                              uri: webSource?.uri,
                                              didCrash: e.nativeEvent?.didCrash,
                                          })
                                          if (e.nativeEvent?.didCrash) {
                                              handleWebViewError(e)
                                          }
                                          return true
                                      }
                                    : undefined
                            }
                            onContentProcessDidTerminate={handleWebViewError}
                            onMessage={handleWebViewMessage}
                            bounces={false}
                            overScrollMode="never"
                            contentMode="mobile"
                            showsHorizontalScrollIndicator={false}
                            showsVerticalScrollIndicator={false}
                            startInLoadingState={false}
                        />
                        {(loadError || retrying || webLoading) && (
                            <View
                                style={[
                                    styles.overlay,
                                    {
                                        backgroundColor: palette.bgColor,
                                        elevation: 1000,
                                    },
                                ]}
                                pointerEvents="auto"
                            >
                                {retrying || webLoading ? (
                                    <ActivityIndicator
                                        size="large"
                                        color={palette.colorBackgroundPrimary300}
                                    />
                                ) : (
                                    renderLoadFailedPanel()
                                )}
                            </View>
                        )}
                        {Platform.OS === 'ios' && visible && !obscuringWebView && (
                            <View
                                {...edgeBackPanResponder.panHandlers}
                                style={styles.edgeSwipeZone}
                            />
                        )}
                    </View>
                )}
            </View>

            {/*
                发布上线期间暂时关闭 WebView 日志按钮入口，避免调试控件出现在用户界面。
                后续需要现场排查时，取消本段 JSX 注释即可恢复入口。
            {isWebViewDebugEnabled && visible && (
                <>
                    <Pressable
                        accessibilityLabel="打开 WebView 调试日志"
                        onPress={() => setDebugVisible(true)}
                        style={[styles.debugEntry, { bottom: webviewBottomOffset + 12 }]}
                    >
                        <Text style={styles.debugEntryText}>WebView 日志</Text>
                    </Pressable>
                    <Modal
                        visible={debugVisible}
                        transparent
                        animationType="slide"
                        onRequestClose={() => setDebugVisible(false)}
                    >
                        <View style={styles.debugModalBackdrop}>
                            <View style={styles.debugModalCard}>
                                <View style={styles.debugModalHeader}>
                                    <Text style={styles.debugModalTitle}>WebView 调试日志</Text>
                                    <View style={styles.debugHeaderActions}>
                                        <Pressable onPress={copyDebugLogs}>
                                            <Text style={styles.debugCopyText}>复制</Text>
                                        </Pressable>
                                        <Pressable onPress={() => setDebugVisible(false)}>
                                            <Text style={styles.debugCloseText}>关闭</Text>
                                        </Pressable>
                                    </View>
                                </View>
                                <Text style={styles.debugHintText}>
                                    存储关键词：网页存储状态变化、网页存储清理异常、本地存储已清理、会话存储已清理
                                </Text>
                                <ScrollView style={styles.debugLogList}>
                                    {debugLogs.length === 0 ? (
                                        <Text style={styles.debugEmptyText}>
                                            暂无日志，请先进入并操作 WebView
                                        </Text>
                                    ) : (
                                        debugLogs.map((item, index) => (
                                            <Text
                                                key={`${item.time}-${index}`}
                                                style={styles.debugLogText}
                                            >
                                                {item.time} {item.label}
                                                {formatDebugExtra(item.extra)
                                                    ? `\n  ${formatDebugExtra(item.extra)}`
                                                    : ''}
                                            </Text>
                                        ))
                                    )}
                                </ScrollView>
                                <Pressable onPress={clearDebugLogs} style={styles.debugClearButton}>
                                    <Text style={styles.debugClearText}>清空日志</Text>
                                </Pressable>
                            </View>
                        </View>
                    </Modal>
                </>
            )}
            */}
        </View>
    )
}

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 1000,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 28,
    },
    overlayMessage: {
        marginBottom: 20,
        textAlign: 'center',
        fontSize: 15,
        lineHeight: 22,
    },
    retryBtn: {
        minWidth: 140,
        alignItems: 'center',
        borderRadius: 999,
        paddingVertical: 12,
        paddingHorizontal: 28,
    },
    retryBtnText: {
        fontSize: 15,
        fontWeight: '600',
    },
    webviewContainer: {
        position: 'absolute',
        left: 0,
        right: 0,
        zIndex: 999,
        elevation: 999,
    },
    webviewClip: {
        overflow: 'hidden',
    },
    show: {
        transform: [{ translateY: 0 }],
        opacity: 1,
    },
    hide: {
        transform: [{ translateY: 2000 }],
        opacity: 0,
    },
    edgeSwipeZone: {
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: 24,
        zIndex: 1001,
        backgroundColor: 'transparent',
    },
    debugEntry: {
        position: 'absolute',
        right: 12,
        bottom: 12,
        zIndex: 2000,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        backgroundColor: '#55b813',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.45)',
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.24,
        shadowRadius: 6,
        elevation: 6,
    },
    debugEntryText: {
        color: '#ffffff',
        fontSize: 12,
        fontWeight: '600',
    },
    debugModalBackdrop: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0, 0, 0, 0.45)',
    },
    debugModalCard: {
        maxHeight: '88%',
        minHeight: 420,
        padding: 16,
        borderTopLeftRadius: 14,
        borderTopRightRadius: 14,
        backgroundColor: '#ffffff',
    },
    debugModalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    debugModalTitle: {
        color: '#111111',
        fontSize: 16,
        fontWeight: '600',
    },
    debugCloseText: {
        color: '#55b813',
        fontSize: 14,
    },
    debugHeaderActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    debugCopyText: {
        color: '#55b813',
        fontSize: 14,
    },
    debugHintText: {
        marginBottom: 8,
        color: '#777777',
        fontSize: 11,
        lineHeight: 16,
    },
    debugLogList: {
        flex: 1,
        marginBottom: 10,
    },
    debugLogText: {
        paddingVertical: 6,
        color: '#333333',
        fontSize: 12,
        lineHeight: 18,
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    debugEmptyText: {
        paddingVertical: 20,
        color: '#888888',
        fontSize: 13,
        textAlign: 'center',
    },
    debugClearButton: {
        alignItems: 'center',
        borderRadius: 6,
        paddingVertical: 10,
        backgroundColor: '#f1f1f1',
    },
    debugClearText: {
        color: '#333333',
        fontSize: 13,
    },
})
