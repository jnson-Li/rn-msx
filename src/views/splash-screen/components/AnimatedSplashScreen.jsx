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

function AnimatedSplashScreen({ children }) {
    const animation = useMemo(() => new Animated.Value(1), [])
    const [isAppReady, setAppReady] = useState(false)
    const [adConfig, setAdConfig] = useState(false)
    const navigation = useNavigation()
    const { theme, isFirstLaunch, userInfo } = useSelector((state) => state.user)
    const [loaded, error] = useFonts({
        iconfont: require('@/assets/iconfont/iconfont.ttf'),
        androidFont: require('@/assets/iconfont/NotoSansSC-Regular.ttf'),
        androidFontMedium: require('@/assets/iconfont/NotoSansSCVariableFontwght.ttf'),
    })
    const { t, i18n } = useTranslation()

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

    function launch() {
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
    }

    useEffect(() => {
        async function prepare() {
            try {
                if (loaded || error) {
                    await new Promise((resolve) => setTimeout(resolve, 2000))
                    launch()
                }
            } catch (e) {
                console.warn('prepare:', e)
            } finally {
            }
        }
        prepare()
    }, [loaded, error])
    return (
        <View className="flex-1">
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
                    className="text-[--color-text]"
                    style={{
                        fontSize: 14,
                        position: 'absolute',
                        bottom: 80,
                        left: 0,
                        right: 0,
                        textAlign: 'center',
                    }}
                >
                    {t('splash_pcreen_page_title')}
                </Text>
            </View>
        </View>
    )
}
export default AnimatedSplashScreen
