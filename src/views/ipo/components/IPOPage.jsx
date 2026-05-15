import { useCallback, useEffect } from 'react'
import { View } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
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

export default function IPOPage() {
    const insets = useSafeAreaInsets()

    useFocusEffect(
        useCallback(() => {
            webviewControl.setWebPath('ipo')
            webviewControl.show()
            syncReload()

            return () => {
                webviewControl.hide()
            }
        }, []),
    )

    useEffect(() => {
        webviewControl.setInsetsTop(insets.top)
        webviewControl.setInseTsBottom(insets.bottom)
    }, [insets.top, insets.bottom])

    useEffect(() => {
        const onNavigate = (payload) => {
            const url = payload?.url
            if (!url || typeof url !== 'string') return

            if (BOTTOM_TAB_SCREENS.has(url)) {
                navigation.goBack()
            } else {
                navigation.goBack()
            }
        }

        emitter.on('NAVIGATE', onNavigate)
        return () => emitter.off('NAVIGATE', onNavigate)
    }, [])

    return <View style={{ flex: 1 }} />
}
