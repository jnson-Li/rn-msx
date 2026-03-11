import { Image } from 'expo-image'
import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import * as SplashScreen from 'expo-splash-screen'
import { BackHandler, Animated, Button, Platform, StyleSheet, Text, View } from 'react-native'
import { useFonts } from 'expo-font'
import { useNavigation } from '@react-navigation/core'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import MsxWebView from '@/views/webview'
import launchDark from '../../../../assets/launchDarkSmall.png'
import launchLight from '../../../../assets/launchLightSmall.png'
import { versionSwitch } from '@/api/auth'
import { setAppType } from '@/store/slices/userslices'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

function AnimatedSplashScreen({ children }) {
    const [adConfig, setAdConfig] = useState(false)
    const [isAppReady, setIsAppReady] = useState(false)
    const [loginLoading, setLoginLoading] = useState(true)
    const navigation = useNavigation()
    const dispatch = useDispatch()
    const insets = useSafeAreaInsets()

    const { theme, isFirstLaunch, userInfo, appType } = useSelector((state) => state.user)
    const [loaded, error] = useFonts({
        iconfont: require('@/assets/iconfont/iconfont.ttf'),
        androidFont: require('@/assets/iconfont/NotoSansSC-Regular.ttf'),
        androidFontMedium: require('@/assets/iconfont/NotoSansSCVariableFontwght.ttf'),
    })
    const { t, i18n } = useTranslation()

    const onImageLoaded = useCallback(async () => {
        try {
            // await SplashScreen.hideAsync()
            // Load stuff
        } catch (e) {
            // handle errors
        } finally {
            // setAppReady(true)
        }
    }, [])
    const getversion = async () => {
        try {
            const res = await versionSwitch()
            console.log('[ 获取版本 ] >', res)
            if (res.extra.code === 0) {
                dispatch(setAppType(res.extra.raw.data))
            }
        } catch (e) {
            console.warn(e)
        } finally {
            setLoginLoading(false)
        }
    }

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
    async function prepare() {
        try {
            if (loaded || error) {
                await new Promise((resolve) => setTimeout(resolve, 2000))
                setIsAppReady(true)
            }
        } catch (e) {
            console.warn(e)
        } finally {
        }
    }

    useEffect(() => {
        getversion()
    }, [])
    useEffect(() => {
        if (loginLoading) return
        if (appType !== 'mobile') {
            launch()
            prepare()
        }
    }, [isAppReady, loginLoading, appType, loaded, error])
    return (
        <View className="relative flex-1">
            <MsxWebView setIsAppReady={setIsAppReady} />
            {!isAppReady && (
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
                            bottom: 80 + insets.bottom,
                            left: 0,
                            right: 0,
                            textAlign: 'center',
                        }}
                    >
                        {t('stonks_brand_slogan')}
                    </Text>
                </View>
            )}
        </View>
    )
}
export default AnimatedSplashScreen
