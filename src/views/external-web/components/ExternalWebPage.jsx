import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, PanResponder, Platform, StyleSheet, View } from 'react-native'
import { useNavigation, usePreventRemove, useRoute } from '@react-navigation/native'
import { WebView } from 'react-native-webview'
import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'
import { emitter } from '@/utils/bus'

const EXTERNAL_WEB_THEME_SCRIPT = `
;(function () {
    function isTransparent(color) {
        return !color || color === 'transparent' || color === 'rgba(0, 0, 0, 0)';
    }

    function findBackgroundColor() {
        var nodes = [document.body, document.documentElement];

        for (var i = 0; i < nodes.length; i += 1) {
            var node = nodes[i];
            if (!node) continue;

            var color = window.getComputedStyle(node).backgroundColor;
            if (!isTransparent(color)) return color;
        }

        return '';
    }

    function postTheme() {
        var backgroundColor = findBackgroundColor();
        if (!backgroundColor || !window.ReactNativeWebView) return;

        window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'EXTERNAL_WEB_THEME',
            payload: { backgroundColor: backgroundColor }
        }));
    }

    postTheme();
    window.setTimeout(postTheme, 300);
    true;
})();
`

const parseColorChannel = (value) => {
    const channel = Number(value)
    return Number.isFinite(channel) ? channel : 255
}

const getReadableHeaderColor = (backgroundColor) => {
    const rgbMatch = String(backgroundColor).match(
        /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i,
    )

    if (!rgbMatch) return '#000000'

    const red = parseColorChannel(rgbMatch[1])
    const green = parseColorChannel(rgbMatch[2])
    const blue = parseColorChannel(rgbMatch[3])
    const luminance = (0.299 * red + 0.587 * green + 0.114 * blue) / 255

    return luminance > 0.55 ? '#000000' : '#ffffff'
}

export default function ExternalWebPage() {
    const navigation = useNavigation()
    const route = useRoute()
    const webViewRef = useRef(null)
    const canGoBackRef = useRef(false)
    const pageTitleRef = useRef('')
    const headerBackgroundRef = useRef('')
    const [canGoBack, setCanGoBack] = useState(false)
    const [loading, setLoading] = useState(true)
    const theme = useSelector((state) => state.user.theme)
    const palette = jsTheme[theme === 'dark' ? 'dark' : 'light']
    const webUrl = route?.params?.webUrl

    const logWebViewDebug = useCallback((label, extra = {}) => {
        if (!__DEV__) return

        // 发布上线期间临时关闭外链 WebView 调试日志；需要排查时取消下一行注释。
        // emitter.emit('WEBVIEW_DEBUG', { label, extra })
    }, [])

    const goBackInWebView = useCallback(() => {
        if (!canGoBackRef.current) return false

        webViewRef.current?.goBack?.()
        return true
    }, [])

    usePreventRemove(canGoBack, () => {
        goBackInWebView()
    })

    useEffect(() => {
        navigation.setOptions({
            gestureEnabled: !canGoBack,
        })
    }, [canGoBack, navigation])

    const edgeBackPanResponder = useRef(
        PanResponder.create({
            onMoveShouldSetPanResponder: (_, gestureState) => {
                if (!canGoBackRef.current) return false

                const absDx = Math.abs(gestureState.dx)
                const absDy = Math.abs(gestureState.dy)

                return gestureState.dx > 8 && absDx > absDy
            },
            onPanResponderRelease: (_, gestureState) => {
                if (gestureState.dx > 60 && gestureState.vx >= 0) {
                    goBackInWebView()
                }
            },
        }),
    ).current

    if (!webUrl) {
        return <View style={[styles.container, { backgroundColor: palette.bgColor }]} />
    }

    return (
        <View style={[styles.container, { backgroundColor: palette.bgColor }]}>
            <WebView
                ref={webViewRef}
                source={{ uri: webUrl }}
                style={{ flex: 1, backgroundColor: palette.bgColor }}
                javaScriptEnabled
                domStorageEnabled
                // 允许 WebView 使用 HTTP 缓存；资源更新由服务端缓存校验和资源版本管理。
                cacheEnabled
                injectedJavaScript={EXTERNAL_WEB_THEME_SCRIPT}
                setSupportMultipleWindows={false}
                onLoadStart={() => {
                    setLoading(true)
                    logWebViewDebug('external.onLoadStart', { uri: webUrl })
                }}
                onLoadEnd={() => {
                    setLoading(false)
                    logWebViewDebug('external.onLoadEnd', { uri: webUrl })
                }}
                onLoad={() => {
                    logWebViewDebug('网页加载结果', {
                        result: '成功',
                        uri: webUrl,
                    })
                }}
                onError={(event) => {
                    const nativeEvent = event?.nativeEvent || {}
                    logWebViewDebug('网页加载结果', {
                        result: '失败',
                        reason: nativeEvent.description || 'WebView 加载错误',
                        code: nativeEvent.code,
                        domain: nativeEvent.domain,
                        uri: nativeEvent.url || webUrl,
                    })
                }}
                onHttpError={(event) => {
                    const nativeEvent = event?.nativeEvent || {}
                    const statusCode = nativeEvent.statusCode
                    if (statusCode == null || statusCode >= 400) {
                        logWebViewDebug('网页加载结果', {
                            result: '失败',
                            reason: nativeEvent.description || `HTTP ${statusCode ?? '未知状态码'}`,
                            statusCode,
                            uri: nativeEvent.url || webUrl,
                        })
                    }
                }}
                onNavigationStateChange={(navState) => {
                    const nextCanGoBack = Boolean(navState?.canGoBack)
                    canGoBackRef.current = nextCanGoBack
                    setCanGoBack(nextCanGoBack)
                    const nextTitle =
                        typeof navState?.title === 'string' ? navState.title.trim() : ''

                    if (
                        nextTitle &&
                        nextTitle !== navState?.url &&
                        nextTitle !== pageTitleRef.current
                    ) {
                        pageTitleRef.current = nextTitle
                        navigation.setOptions({ title: nextTitle })
                    }
                }}
                onMessage={(event) => {
                    let data = {}
                    try {
                        data = JSON.parse(event?.nativeEvent?.data || '{}')
                    } catch {
                        return
                    }

                    const backgroundColor = data?.payload?.backgroundColor
                    if (data?.type === 'WEBVIEW_STORAGE_STATE') {
                        logWebViewDebug('网页存储状态变化', data.payload)
                    }
                    if (data?.type === 'WEBVIEW_STORAGE_RESET_ERROR') {
                        logWebViewDebug('网页存储清理异常', data.payload)
                    }
                    if (
                        data?.type === 'EXTERNAL_WEB_THEME' &&
                        typeof backgroundColor === 'string' &&
                        backgroundColor &&
                        backgroundColor !== headerBackgroundRef.current
                    ) {
                        headerBackgroundRef.current = backgroundColor
                        const headerTintColor = getReadableHeaderColor(backgroundColor)

                        navigation.setOptions({
                            headerTintColor,
                            headerStyle: {
                                backgroundColor,
                            },
                        })
                    }
                }}
                bounces={false}
                overScrollMode="never"
                contentMode="mobile"
                showsHorizontalScrollIndicator={false}
                showsVerticalScrollIndicator={false}
                startInLoadingState={false}
            />
            {loading && (
                <View style={[styles.loading, { backgroundColor: palette.bgColor }]}>
                    <ActivityIndicator size="large" color={palette.colorBackgroundPrimary300} />
                </View>
            )}
            {Platform.OS === 'ios' && canGoBack && !loading && (
                <View {...edgeBackPanResponder.panHandlers} style={styles.edgeSwipeZone} />
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    loading: {
        ...StyleSheet.absoluteFillObject,
        alignItems: 'center',
        justifyContent: 'center',
    },
    edgeSwipeZone: {
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: 24,
        zIndex: 1,
        backgroundColor: 'transparent',
    },
})
