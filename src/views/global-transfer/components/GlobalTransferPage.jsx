import { useCallback, useEffect } from 'react'
import { View } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { webviewControl } from '@/views/webview/WebViewProvider'
import { syncReload } from '@/views/webview/sync'

export default function GlobalTransferPage() {
    const insets = useSafeAreaInsets()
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

    return <View style={{ flex: 1 }} />
}
