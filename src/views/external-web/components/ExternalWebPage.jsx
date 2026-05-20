import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, PanResponder, Platform, StyleSheet, View } from 'react-native'
import { useNavigation, usePreventRemove, useRoute } from '@react-navigation/native'
import { WebView } from 'react-native-webview'
import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'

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
                injectedJavaScript={EXTERNAL_WEB_THEME_SCRIPT}
                setSupportMultipleWindows={false}
                onLoadStart={() => setLoading(true)}
                onLoadEnd={() => setLoading(false)}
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
