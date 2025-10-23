import React, { useEffect, useState, useCallback, useRef } from 'react'
import * as SplashScreen from 'expo-splash-screen'
import { BackHandler, ToastAndroid } from 'react-native'
import { useFonts } from 'expo-font'
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight'
import { setKeyboardHeight } from '@/store/slices/globleslices'
import { useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'

import { View } from 'react-native'
SplashScreen.preventAutoHideAsync()

const SplashScreenPage = ({ children }) => {
    const [appIsReady, setAppIsReady] = useState(false)
    const [loaded, error] = useFonts({
        iconfont: require('@/assets/iconfont/iconfont.ttf'),
        androidFont: require('@/assets/iconfont/NotoSansSC-Regular.ttf'),
        androidFontMedium: require('@/assets/iconfont/NotoSansSCVariableFontwght.ttf'),
    })
    const { t, i18n } = useTranslation()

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

            ToastAndroid.show(t('exit_application'), ToastAndroid.SHORT)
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
                if (loaded || error) {
                    setAppIsReady(true)
                }
            } catch (e) {
                console.warn(e)
            } finally {
            }
        }
        prepare()
    }, [loaded, error])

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
