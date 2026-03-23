import { Image } from 'expo-image'
import React, { useEffect, useCallback, useRef, useMemo, useState } from 'react'
import { Text, View } from 'react-native'
import { useFonts } from 'expo-font'
import { useNavigation } from '@react-navigation/core'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import launchDark from '../../../../assets/launchDarkSmall.png'
import launchLight from '../../../../assets/launchLightSmall.png'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { setSplashDelayLastShownAt } from '@/store/slices/app-slice'
import { hideNativeSplashOnce } from '@/utils/native-splash'

const SPLASH_DELAY_MS = 2000
const SPLASH_DELAY_COOLDOWN_MS = 12 * 60 * 60 * 1000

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

    const launch = useCallback(() => {
        if (isFirstLaunch) {
            // 1. 新用户：展示引导页
            navigation.reset({
                index: 0,
                routes: [{ name: 'Guide' }],
            })
        } else {
            // 2. 非首次：有广告则展示广告
            if (adConfig) {
                navigation.reset({
                    index: 0,
                    routes: [{ name: 'Advertisement' }],
                })
            } else {
                // 无广告
                navigation.reset({
                    index: 0,
                    routes: [{ name: 'BottomTabs' }],
                })
            }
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
