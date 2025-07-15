import React, { useEffect, useState, useCallback, useRef } from 'react'
import * as SplashScreen from 'expo-splash-screen'
import { BackHandler, ToastAndroid } from 'react-native'
import { useFonts } from 'expo-font'
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight'
import { setKeyboardHeight } from '@/store/slices/globleslices'
import { useDispatch } from 'react-redux'

import { View } from 'react-native'
SplashScreen.preventAutoHideAsync()

const SplashScreenPage = ({ children }) => {
    const [appIsReady, setAppIsReady] = useState(false)
    const [loaded, error] = useFonts({
        iconfont: require('@/assets/iconfont/iconfont.ttf'),
    })

    const dispatch = useDispatch()
    const keyboardHeight = useKeyboardHeight()
    const lastBackPressTime = useRef(0)

    useEffect(() => {
        const backAction = () => {
            const currentTime = Date.now()
            const timeDiff = currentTime - lastBackPressTime.current

            if (timeDiff < 2000) {
                BackHandler.exitApp()
                return true
            }

            ToastAndroid.show('再按一次退出应用', ToastAndroid.SHORT)
            lastBackPressTime.current = currentTime
            return true
        }

        const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction)

        return () => backHandler.remove()
    }, [])

    useEffect(() => {
        dispatch(setKeyboardHeight(keyboardHeight))
    }, [keyboardHeight])

    useEffect(() => {
        async function prepare() {
            try {
                // 在此加载字体、数据等
                await new Promise((resolve) => setTimeout(resolve, 2000))
            } catch (e) {
                console.warn(e)
            } finally {
                setAppIsReady(true)
            }
        }
        prepare()
    }, [])

    const onLayoutRootView = useCallback(async () => {
        if (appIsReady) {
            await SplashScreen.hideAsync() // 隐藏启动页
        }
    }, [appIsReady])

    if (!appIsReady) {
        return null
    }

    return (
        <View style={{ flex: 1 }} onLayout={onLayoutRootView}>
            {children}
        </View>
    )
}

export default SplashScreenPage
