import React, { useEffect, useCallback, useRef, useMemo, useState } from 'react'
import { Text, View } from 'react-native'
import { useFonts } from 'expo-font'
import { useNavigation } from '@react-navigation/core'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import LottieView from 'lottie-react-native'
import launchDark from '@/assets/images/homeImgs/launchDark.json'
import launchLight from '@/assets/images/homeImgs/launchLight.json'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { setSplashDelayLastShownAt } from '@/store/slices/app-slice'
import { hideNativeSplashOnce } from '@/utils/native-splash'
const SPLASH_DELAY_MS = 2000
const SPLASH_DELAY_COOLDOWN_MS = 12 * 60 * 60 * 1000
const SPLASH_READY_FALLBACK_MS = 1500

function AnimatedSplashScreen() {
    const adConfig = false
    const [isSplashImageReady, setIsSplashImageReady] = useState(false)
    const hasPreparedRef = useRef(false)
    const navigation = useNavigation()
    const dispatch = useDispatch()
    const insets = useSafeAreaInsets()

    const { theme, isFirstLaunch } = useSelector((state) => state.user)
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
    const { t } = useTranslation()
    const shouldShowAnimatedSplash = useMemo(() => {
        if (!splashDelayLastShownAt) return true
        return Date.now() - splashDelayLastShownAt >= SPLASH_DELAY_COOLDOWN_MS
    }, [splashDelayLastShownAt])

    const onImageLoaded = useCallback(async () => {
        try {
            await hideNativeSplashOnce()
        } catch (e) {
        } finally {
            setIsSplashImageReady(true)
        }
    }, [])

    useEffect(() => {
        if (isSplashImageReady) return

        const timer = setTimeout(async () => {
            try {
                await hideNativeSplashOnce()
            } catch (e) {
            } finally {
                setIsSplashImageReady(true)
            }
        }, SPLASH_READY_FALLBACK_MS)

        return () => clearTimeout(timer)
    }, [isSplashImageReady])

    const launch = useCallback(() => {
        // 暂时关闭首次启动引导页
        // if (isFirstLaunch) {
        //     navigation.reset({
        //         index: 0,
        //         routes: [{ name: 'Guide' }],
        //     })
        //     return
        // }

        if (adConfig) {
            navigation.reset({
                index: 0,
                routes: [{ name: 'Advertisement' }],
            })
        } else {
            navigation.reset({
                index: 0,
                routes: [{ name: 'BottomTabs' }],
            })
        }
    }, [adConfig, isFirstLaunch, navigation])

    useEffect(() => {
        if (!shouldShowAnimatedSplash) {
            setIsSplashImageReady(true)
        }
    }, [shouldShowAnimatedSplash])

    useEffect(() => {
        async function prepare() {
            try {
                if ((loaded || error) && isSplashImageReady && !hasPreparedRef.current) {
                    hasPreparedRef.current = true

                    if (shouldShowAnimatedSplash) {
                        await new Promise((resolve) => setTimeout(resolve, SPLASH_DELAY_MS))
                        dispatch(setSplashDelayLastShownAt(Date.now()))
                    }

                    launch()
                }
            } catch (e) {
                console.warn('prepare:', e)
            } finally {
            }
        }
        prepare()
    }, [dispatch, error, isSplashImageReady, launch, loaded, shouldShowAnimatedSplash])

    if (!shouldShowAnimatedSplash) {
        return null
    }

    return (
        <View className="relative flex-1">
            <View
                style={{
                    position: 'absolute',
                    top: 0,
                    right: 0,
                    bottom: 0,
                    left: 0,
                    zIndex: 999,
                }}
                className=" bg-[--bg-color]"
            >
                <LottieView
                    source={theme === 'dark' ? launchDark : launchLight}
                    style={{
                        width: '100%',
                        height: '90%',
                    }}
                    resizeMode="contain"
                    autoPlay
                    loop
                    onAnimationLoaded={onImageLoaded}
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
