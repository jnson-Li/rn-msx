import { Image } from 'expo-image'
import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import * as SplashScreen from 'expo-splash-screen'
import { BackHandler, Animated, Button, Platform, StyleSheet, Text, View } from 'react-native'
import { useFonts } from 'expo-font'
import { useNavigation } from '@react-navigation/core'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import launchDark from '../../../../assets/launchDarkSmall.png'
import launchLight from '../../../../assets/launchLightSmall.png'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { setSplashDelayLastShownAt } from '@/store/slices/app-slice'

const SPLASH_DELAY_MS = 2000
const SPLASH_DELAY_COOLDOWN_MS = 12 * 60 * 60 * 1000

function AnimatedSplashScreen({ children }) {
    const [adConfig, setAdConfig] = useState(false)
    const [isAppReady, setIsAppReady] = useState(false)
    const [loginLoading, setLoginLoading] = useState(true)
    const [isSplashImageReady, setIsSplashImageReady] = useState(false)
    const hasPreparedRef = useRef(false)
    const navigation = useNavigation()
    const dispatch = useDispatch()
    const insets = useSafeAreaInsets()

    const { theme, isFirstLaunch, userInfo, appType } = useSelector((state) => state.user)
    const { splashDelayLastShownAt } = useSelector((state) => state.appFlags)
    const [loaded, error] = useFonts({
        iconfont: require('@/assets/iconfont/iconfont.ttf'),
        androidFont: require('@/assets/fonts/NotoSansSC-Regular.ttf'),
        androidFontMedium: require('@/assets/fonts/NotoSansSCVariableFontwght.ttf'),
        MaisonNeueMedium: require('@/assets/fonts/MaisonNeueMedium.otf'),
        MaisonNeueBook: require('@/assets/fonts/MaisonNeueBook.otf'),
        MaisonNeueDemi: require('@/assets/fonts/MaisonNeueDemi.otf'),
        TestMartinaPlantijn: require('@/assets/fonts/TestMartinaPlantijn-Bold.otf'),
    })
    const { t, i18n } = useTranslation()

    const onImageLoaded = useCallback(async () => {
        try {
            await SplashScreen.hideAsync()
        } catch (e) {
        } finally {
            setIsSplashImageReady(true)
        }
    }, [])

    const launch = useCallback(() => {
        if (isFirstLaunch) {
            // 1. 新用户：展示引导页
            navigation.reset({
                index: 0,
                routes: [{ name: 'Guide' }],
            })
        } else {
            // 2. 非首次：有广告则展示广告，没有就直接看登录状态
            if (adConfig) {
                navigation.reset({
                    index: 0,
                    routes: [{ name: 'Advertisement' }],
                })
            } else {
                // 无广告：只展示启动页，然后根据是否登录跳转
                if (Object.keys(userInfo).length > 0) {
                    navigation.reset({
                        index: 0,
                        routes: [{ name: 'BottomTabs' }],
                    })
                } else {
                    navigation.reset({
                        index: 0,
                        routes: [{ name: 'Login', params: { screen: 'Register' } }],
                    })
                }
            }
        }
    }, [adConfig, isFirstLaunch, navigation, userInfo])
    useEffect(() => {
        async function prepare() {
            try {
                // 先确保字体准备完成，且原生 splash 已经被当前启动页图片安全地隐藏，
                // 避免第二次启动不走延时分支时，先 reset 路由导致原生 splash 留在屏幕上。
                if ((loaded || error) && isSplashImageReady && !hasPreparedRef.current) {
                    hasPreparedRef.current = true
                    const now = Date.now()
                    const shouldWait =
                        !splashDelayLastShownAt ||
                        now - splashDelayLastShownAt >= SPLASH_DELAY_COOLDOWN_MS

                    if (shouldWait) {
                        await new Promise((resolve) => setTimeout(resolve, SPLASH_DELAY_MS))
                        dispatch(setSplashDelayLastShownAt(now))
                    }

                    launch()
                }
            } catch (e) {
                console.warn('prepare:', e)
            } finally {
            }
        }
        prepare()
    }, [dispatch, error, isSplashImageReady, launch, loaded, splashDelayLastShownAt])
    return (
        <View className="relative flex-1">
            <View
                style={[StyleSheet.absoluteFillObject, { zIndex: 999 }]}
                className=" bg-[--bg-color]"
            >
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
                    className="text-[--color-text]"
                    style={{
                        fontSize: 14,
                        position: 'absolute',
                        bottom: 44 + insets.bottom,
                        left: 0,
                        right: 0,
                        textAlign: 'center',
                    }}
                >
                    {t('stonks_brand_slogan')}
                </Text>
            </View>
        </View>
    )
}
export default AnimatedSplashScreen
