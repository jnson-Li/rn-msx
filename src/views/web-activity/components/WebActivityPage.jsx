import { useCallback, useEffect } from 'react'
import { Platform, View } from 'react-native'
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import * as NavigationBar from 'expo-navigation-bar'
import { useSelector } from 'react-redux'
import { webviewControl } from '@/views/webview/WebViewProvider'
import { syncReload } from '@/views/webview/sync'
import { emitter } from '@/utils/bus'
import navigation from '@/navigation/navigation'

const BOTTOM_TAB_SCREENS = new Set([
    'HomePage',
    'MarketPage',
    'ContractPage',
    'Wallet',
    'AccontPage',
])

const FORCE_DARK_ACTIVITY_PATHS = new Set(['benefit-center'])
const FORCED_DARK_BACKGROUND = '#000000'

function shouldForceDarkAppearance(webUrl) {
    if (!webUrl || typeof webUrl !== 'string') return false

    const normalizedUrl = webUrl.toLowerCase()
    return Array.from(FORCE_DARK_ACTIVITY_PATHS).some((path) => normalizedUrl.includes(path))
}

export default function WebActivityPage() {
    const insets = useSafeAreaInsets()
    const routeNavigation = useNavigation()
    const route = useRoute()
    const webUrl = route?.params?.webUrl
    const pageTitle = route?.params?.title
    const appTheme = useSelector((state) => state.user.theme)
    const forceDarkAppearance = shouldForceDarkAppearance(webUrl)

    useFocusEffect(
        useCallback(() => {
            if (!webUrl) return

            webviewControl.setAppearanceTheme(forceDarkAppearance ? 'dark' : null)
            webviewControl.setWebUri(webUrl)
            webviewControl.show()
            // remount 后旧 WebView 会立刻销毁；延后一帧再 sync，避免 inject 打到空 ref / 竞态触发残留 loading
            const syncTimer = setTimeout(() => {
                syncReload()
            }, 0)

            return () => {
                clearTimeout(syncTimer)
                webviewControl.hide()
                webviewControl.setAppearanceTheme(null)
            }
        }, [forceDarkAppearance, webUrl]),
    )

    useEffect(() => {
        routeNavigation.setOptions({
            title: pageTitle || 'Activity',
            headerStyle: forceDarkAppearance ? { backgroundColor: FORCED_DARK_BACKGROUND } : {},
            headerTintColor: forceDarkAppearance ? '#ffffff' : undefined,
        })
    }, [forceDarkAppearance, pageTitle, routeNavigation])

    useEffect(() => {
        if (!forceDarkAppearance || Platform.OS !== 'android') return

        const restoreColor = appTheme === 'dark' ? '#000000' : '#ffffff'

        ;(async () => {
            try {
                await NavigationBar.setBackgroundColorAsync(FORCED_DARK_BACKGROUND)
            } catch (error) {
                console.log('NavigationBar error:', error)
            }
        })()

        return () => {
            ;(async () => {
                try {
                    await NavigationBar.setBackgroundColorAsync(restoreColor)
                } catch (error) {
                    console.log('NavigationBar restore error:', error)
                }
            })()
        }
    }, [appTheme, forceDarkAppearance])

    useEffect(() => {
        webviewControl.setInsetsTop(insets.top)
        webviewControl.setInseTsBottom(insets.bottom)
    }, [insets.top, insets.bottom])

    useEffect(() => {
        const onNavigate = (payload) => {
            const url = payload?.url
            if (!url || typeof url !== 'string') return

            const params = payload?.params ?? {}
            webviewControl.hide()

            if (BOTTOM_TAB_SCREENS.has(url)) {
                navigation.navigateToBottomTab(url, params)
                return
            }

            if (url === 'BottomTabs' && typeof params?.screen === 'string') {
                const tabScreen = params.screen
                const tabParams = params.params ?? {}
                if (BOTTOM_TAB_SCREENS.has(tabScreen)) {
                    navigation.navigateToBottomTab(tabScreen, tabParams)
                } else {
                    navigation.navigate('BottomTabs', params)
                }
                return
            }

            navigation.replace(url, params)
        }

        emitter.on('NAVIGATE', onNavigate)
        return () => emitter.off('NAVIGATE', onNavigate)
    }, [])

    useEffect(() => {
        const onGoBack = () => {
            webviewControl.hide()
            navigation.goBack()
        }

        emitter.on('GO_BACK', onGoBack)
        return () => emitter.off('GO_BACK', onGoBack)
    }, [])

    useEffect(() => {
        const unsubscribe = routeNavigation.addListener('beforeRemove', (event) => {
            if (!webviewControl.canGoBack()) return

            event.preventDefault()
            webviewControl.goBack()
        })

        return unsubscribe
    }, [routeNavigation])

    return (
        <View
            style={{
                flex: 1,
                backgroundColor: forceDarkAppearance ? FORCED_DARK_BACKGROUND : 'transparent',
            }}
        >
            {forceDarkAppearance && (
                <StatusBar
                    style="light"
                    translucent={true}
                    backgroundColor={FORCED_DARK_BACKGROUND}
                />
            )}
        </View>
    )
}
