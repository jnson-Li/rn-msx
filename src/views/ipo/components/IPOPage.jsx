import { useCallback, useEffect } from 'react'
import { View } from 'react-native'
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native'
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
    const routeNavigation = useNavigation()
    const route = useRoute()
    const webUrl = route?.params?.webUrl
    const pageTitle = route?.params?.title

    useFocusEffect(
        useCallback(() => {
            if (webUrl) {
                webviewControl.setWebUri(webUrl)
            } else {
                webviewControl.setWebPath('ipo')
            }
            webviewControl.show()
            syncReload()

            return () => {
                webviewControl.hide()
            }
        }, [webUrl]),
    )

    useEffect(() => {
        routeNavigation.setOptions({
            title: pageTitle || 'IPO',
        })
    }, [pageTitle, routeNavigation])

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
