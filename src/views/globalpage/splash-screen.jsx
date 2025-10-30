import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import * as SplashScreen from 'expo-splash-screen'
import {
    BackHandler,
    ToastAndroid,
    Animated,
    Button,
    Platform,
    StyleSheet,
    Text,
    View,
} from 'react-native'
import { useFonts } from 'expo-font'
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight'
import { setKeyboardHeight } from '@/store/slices/globleslices'
import { useTranslation } from 'react-i18next'
import { useSelector, useDispatch } from 'react-redux'
import { Image } from 'expo-image'

import launchDark from '../../../assets/launchDarkSmall.png'
import launchLight from '../../../assets/launchLightSmall.png'
SplashScreen.preventAutoHideAsync()

const SplashScreenPage = ({ children }) => {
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

    return <AnimatedSplashScreen>{children}</AnimatedSplashScreen>
}

function AnimatedSplashScreen({ children }) {
    const animation = useMemo(() => new Animated.Value(1), [])
    const [isAppReady, setAppReady] = useState(false)
    const [isSplashAnimationComplete, setAnimationComplete] = useState(false)
    const { theme } = useSelector((state) => state.user)
    const [loaded, error] = useFonts({
        iconfont: require('@/assets/iconfont/iconfont.ttf'),
        androidFont: require('@/assets/iconfont/NotoSansSC-Regular.ttf'),
        androidFontMedium: require('@/assets/iconfont/NotoSansSCVariableFontwght.ttf'),
    })
    const { t, i18n } = useTranslation()

    useEffect(() => {
        SplashScreen.hide()
        async function prepare() {
            try {
                if (loaded || error) {
                    await new Promise((resolve) => setTimeout(resolve, 1000))
                    setAppReady(true)
                }
            } catch (e) {
                console.warn(e)
            } finally {
            }
        }
        prepare()
    }, [loaded, error])

    const onImageLoaded = useCallback(async () => {
        try {
            await SplashScreen.hideAsync()
            // Load stuff
        } catch (e) {
            // handle errors
        } finally {
            // setAppReady(true)
        }
    }, [])

    return (
        <View className="flex-1">
            {isAppReady ? (
                children
            ) : (
                <View className="flex-1 relative bg-[--bg-color]">
                    <Image
                        source={theme === 'dark' ? launchDark : launchLight}
                        style={{
                            width: 136,
                            height: 44,
                            position: 'absolute',
                            left: '50%',
                            top: '40%',
                            transform: [{ translateX: -68 }, { translateY: -22 }],
                            resizeMode: 'contain',
                        }}
                        onLoadEnd={onImageLoaded}
                    />
                    <Text
                        style={{
                            fontSize: 14,
                            position: 'absolute',
                            bottom: 80,
                            left: 0,
                            right: 0,
                            textAlign: 'center',
                            color: 'var(--text-color)',
                        }}
                    >
                        {t('splash_pcreen_page_title')}
                    </Text>
                </View>
            )}
        </View>
    )
}

export default SplashScreenPage
