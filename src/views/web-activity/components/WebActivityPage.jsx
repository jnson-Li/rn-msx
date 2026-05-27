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

export default function WebActivityPage() {
    const insets = useSafeAreaInsets()
    const routeNavigation = useNavigation()
    const route = useRoute()
    const webUrl = route?.params?.webUrl
    const pageTitle = route?.params?.title

    useFocusEffect(
        useCallback(() => {
            if (!webUrl) return

            webviewControl.setWebUri(webUrl)
            webviewControl.show()
            syncReload()

            return () => {
                webviewControl.hide()
            }
        }, [webUrl]),
    )
    // 这里不用设置 title
    // useEffect(() => {
    //     routeNavigation.setOptions({
    //         title: pageTitle || 'Activity',
    //     })
    // }, [pageTitle, routeNavigation])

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

    return <View style={{ flex: 1 }} />
}
