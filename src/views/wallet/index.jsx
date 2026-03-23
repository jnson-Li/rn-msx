import { useCallback, useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs'
import { useFocusEffect, useIsFocused } from '@react-navigation/native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { webviewControl } from '@/views/webview/WebViewProvider'
import { syncReload } from '@/views/webview/sync'
import { getTransferInfo, xcardRechargeRate } from '@/api/xcard'
import { getUserType } from '@/api/auth'
import { useSelector, useDispatch } from 'react-redux'
import NotYetOpen from '@/components/NotYetOpen'

export default function WalletH5Page({ route, navigation }) {
    const tabBarHeight = useBottomTabBarHeight()
    const insets = useSafeAreaInsets()
    const [userType, setUserType] = useState(null)
    const userInfo = useSelector((state) => state.user.userInfo)
    const [notYetOpenSheet, setNotYetOpenSheet] = useState({ visible: false, presentKey: 0 })
    const isFocused = useIsFocused()
    const isUserRechageRef = useRef(null)

    useEffect(() => {
        if (!userInfo?.email) return
        getUserType({ email: userInfo?.email })
            .then((res) => {
                console.log('[ getUserType ] >', res)
                setUserType(res.data?.userType) //res.data?.userType
            })
            .catch((err) => {
                console.log('获取用户来源失败', err)
            })
        xcardRechargeRate().then((res) => {
            isUserRechageRef.current = res.data?.hasBindCard
        })
    }, [isFocused, userInfo?.email])

    // 进入页面显示 WebView，离开页面隐藏（WebView 常驻实现“预加载/秒开”）
    useFocusEffect(
        useCallback(() => {
            if (userType == null) return

            if (userType == 1) {
                console.log('[ getUserType ] >>>>>>>>>>>>>>>>>', userType)
                // Android 下原生 WebView 可能盖住 BottomSheet，先隐藏 WebView 再下一帧弹窗
                webviewControl.hide()
                const timer = setTimeout(() => {
                    setNotYetOpenSheet((s) => ({
                        visible: true,
                        presentKey: s.presentKey + 1,
                    }))
                }, 0)

                return () => {
                    clearTimeout(timer)
                    webviewControl.hide()
                }
            }

            webviewControl.show()
            syncReload()

            return () => {
                webviewControl.hide()
            }
        }, [userType]),
    )

    // 让 WebView 层适配 TabBar + 安全区（须包含 insets.bottom，否则异步得到的安全区不会同步到 WebView）
    useEffect(() => {
        webviewControl.setTabBarHeight(tabBarHeight)
        webviewControl.setInsetsTop(insets.top)
        webviewControl.setInseTsBottom(insets.bottom)
    }, [tabBarHeight, insets.top, insets.bottom])

    return (
        <View style={{ flex: 1 }}>
            <NotYetOpen
                open={notYetOpenSheet.visible}
                presentKey={notYetOpenSheet.presentKey}
                onClose={() => {
                    setNotYetOpenSheet((s) => ({ ...s, visible: false }))
                    navigation.goBack()
                }}
            />
        </View>
    )
}
