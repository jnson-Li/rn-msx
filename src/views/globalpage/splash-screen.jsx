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

import launchDark from '../../../assets/launchDark.png'
import launchLight from '../../../assets/launchLight.png'
SplashScreen.preventAutoHideAsync().catch(() => {
    /* reloading the app might trigger some race conditions, ignore them */
})
const SplashScreenPage = ({ children }) => {
    // const [appIsReady, setAppIsReady] = useState(false)
    const [isSplashReady, setSplashReady] = useState(false)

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
                    setSplashReady(true)
                }
            } catch (e) {
                console.warn(e)
            } finally {
            }
        }
        prepare()
    }, [loaded, error])

    if (!isSplashReady) {
        return null
    }

    return <AnimatedSplashScreen>{children}</AnimatedSplashScreen>
}

function AnimatedSplashScreen({ children }) {
    const animation = useMemo(() => new Animated.Value(1), [])
    const [isAppReady, setAppReady] = useState(false)
    const [isSplashAnimationComplete, setAnimationComplete] = useState(false)
    const { theme } = useSelector((state) => state.user)

    useEffect(() => {
        if (isAppReady) {
            Animated.timing(animation, {
                toValue: 0,
                duration: 1000,
                useNativeDriver: true,
            }).start(() => setAnimationComplete(true))
        }
    }, [isAppReady])

    const onImageLoaded = useCallback(async () => {
        try {
            await SplashScreen.hideAsync()
            // Load stuff
            await new Promise((resolve) => setTimeout(resolve, 2000))
        } catch (e) {
            // handle errors
        } finally {
            setAppReady(true)
        }
    }, [])

    return (
        <View style={{ flex: 1 }}>
            {isAppReady && children}
            {!isSplashAnimationComplete && (
                <Animated.View
                    pointerEvents="none"
                    style={[
                        StyleSheet.absoluteFill,
                        {
                            backgroundColor: '#ffffff',
                            opacity: animation,
                        },
                    ]}
                >
                    <Animated.Image
                        style={{
                            width: '100%',
                            height: '100%',
                            resizeMode: 'cover',
                            transform: [
                                {
                                    scale: animation,
                                },
                            ],
                        }}
                        source={theme === 'dark' ? launchDark : launchLight}
                        onLoadEnd={onImageLoaded}
                        fadeDuration={0}
                    />
                </Animated.View>
            )}
        </View>
    )
}

function MainScreen() {
    const onReloadPress = useCallback(() => {
        if (Platform.OS === 'web') {
            location.reload()
        } else {
            Updates.reloadAsync()
        }
    }, [])

    return (
        <View
            style={{
                flex: 1,
                backgroundColor: 'plum',
                alignItems: 'center',
                justifyContent: 'center',
            }}
        >
            <Text
                style={{
                    color: 'black',
                    fontSize: 30,
                    marginBottom: 15,
                    fontWeight: 'bold',
                }}
            >
                Pretty Cool!
            </Text>
            <Button title="Run Again" onPress={onReloadPress} />
        </View>
    )
}

export default SplashScreenPage
