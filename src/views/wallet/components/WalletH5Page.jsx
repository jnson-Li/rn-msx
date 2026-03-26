import { useCallback, useEffect } from 'react'
import { View } from 'react-native'
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs'
import { useFocusEffect } from '@react-navigation/native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { webviewControl } from '@/views/webview/WebViewProvider'
import { syncReload } from '@/views/webview/sync'

export default function WalletH5Page() {
    const tabBarHeight = useBottomTabBarHeight()
    const insets = useSafeAreaInsets()

    // 进入页面显示 WebView，离开页面隐藏（WebView 常驻实现“预加载/秒开”）
    useFocusEffect(
        useCallback(() => {
            webviewControl.setWebPath('xcard')
            webviewControl.show()
            syncReload()
            return () => {
                webviewControl.hide()
            }
        }, []),
    )

    // 让 WebView 层适配 TabBar + 安全区（须包含 insets.bottom，否则异步得到的安全区不会同步到 WebView）
    useEffect(() => {
        webviewControl.setTabBarHeight(tabBarHeight)
        webviewControl.setInsetsTop(insets.top)
        webviewControl.setInseTsBottom(insets.bottom)
    }, [tabBarHeight, insets.top, insets.bottom])

    return <View style={{ flex: 1 }} />
}
