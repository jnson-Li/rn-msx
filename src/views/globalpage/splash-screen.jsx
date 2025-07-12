import React, { useEffect, useState, useCallback } from 'react'
import * as SplashScreen from 'expo-splash-screen'
// import { ImageBackground } from 'react-native'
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

    useEffect(() => {
        dispatch(setKeyboardHeight(keyboardHeight)) // 设置键盘高度
    }, [keyboardHeight])

    useEffect(() => {
        async function prepare() {
            try {
                // 在此加载字体、数据等
                await new Promise((resolve) => setTimeout(resolve, 2000)) // 模拟加载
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
