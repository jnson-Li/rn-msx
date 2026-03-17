import { useEffect, useCallback } from 'react'
import { View } from 'react-native'
import { webviewControl } from '@/views/webview/WebViewProvider'
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs'
import { useFocusEffect } from '@react-navigation/native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
export default function WalletH5Page() {
    const tabBarHeight = useBottomTabBarHeight()
    const insets = useSafeAreaInsets()
    useFocusEffect(
        useCallback(() => {
            webviewControl.show()

            return () => {
                webviewControl.hide()
            }
        }, []),
    )

    useEffect(() => {
        webviewControl.setTabBarHeight(tabBarHeight)
        webviewControl.setInsetsTop(insets.top)
    }, [tabBarHeight])
    return <View style={{ flex: 1 }} />
}
