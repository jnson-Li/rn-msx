import { useCallback, useEffect } from 'react'
import { View } from 'react-native'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { webviewControl } from '@/views/webview/WebViewProvider'
import { syncReload } from '@/views/webview/sync'
import { emitter } from '@/utils/bus'
import navigation from '@/navigation/navigation'

/** 与 bottom-tabs.js 中 routename 一致，需进 Tab 容器 */
const BOTTOM_TAB_SCREENS = new Set([
    'HomePage',
    'MarketPage',
    'ContractPage',
    'Wallet',
    'AccontPage',
])

export default function GlobalTransferPage() {
    const insets = useSafeAreaInsets()
    const routeNavigation = useNavigation()
    useFocusEffect(
        useCallback(() => {
            webviewControl.setWebPath('globalTransfer')
            webviewControl.show()
            syncReload()
            return () => {
                webviewControl.hide()
            }
        }, []),
    )

    // 让 WebView 层适配 TabBar + 安全区（须包含 insets.bottom，否则异步得到的安全区不会同步到 WebView）
    useEffect(() => {
        // GlobalTransfer 的 header 已在路由里关闭，这里只需要安全区即可
        webviewControl.setInsetsTop(insets.top)
        webviewControl.setInseTsBottom(insets.bottom)
    }, [insets.top, insets.bottom])

    useEffect(() => {
        const onNavigate = (payload) => {
            const url = payload?.url
            if (!url || typeof url !== 'string') return

            if (BOTTOM_TAB_SCREENS.has(url)) {
                // navigation.replace('BottomTabs', { screen: url })
                navigation.goBack()
            } else {
                // navigation.replace(url)
                navigation.goBack()
            }
        }
        emitter.on('NAVIGATE', onNavigate)
        return () => emitter.off('NAVIGATE', onNavigate)
    }, [])

    useEffect(() => {
        const unsubscribe = routeNavigation.addListener('beforeRemove', (event) => {
            if (!webviewControl.canGoBack()) return

            event.preventDefault()
            webviewControl.goBack()
        })

        return unsubscribe
    }, [routeNavigation])

    return <View style={{ flex: 1 }} />
}
