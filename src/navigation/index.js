import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native'
import { publicRoutes } from './router-defintions'
import { jsTheme as navigateTheme } from '@/theme/jstheme'
import { useMemo, useEffect, useRef, useState, useCallback } from 'react'
import SafeArealayout from '@/layout/safe-area-layout'
import { navigationRef } from './navigation'
import { hideNativeSplashOnce } from '@/utils/native-splash'
import { BackHandler, Platform, ToastAndroid, View, Pressable, Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { emitter } from '@/utils/bus'
import { forceLogoutToLogin } from '@/utils/logout'
import useFavoriteMarketCacheRefresh from '@/hooks/useFavoriteMarketCacheRefresh'
import { preloadServiceToken } from '@/utils/intercom'
import { initJPush } from '@/utils/jpush'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { webviewControl } from '@/views/webview/WebViewProvider'

import BackIcon from '@/assets/icon/BackIcon'
import TradeRealtimeScope, {
    isTradeRealtimeRouteActive,
} from '@/features/trade/shared/context/TradeRealtimeScope'

// 必须放在组件外：写在 RootRouter 内部会让每次 render 都生成新的 Navigator 组件类型，
// React 会把整棵导航树卸载重挂（退出登录时 resetAppSession 触发 render，登录页因此挂载两次）
const RootNavigator = createNativeStackNavigator()

const BOTTOM_TAB_ROUTES = new Set([
    'HomePage',
    'MarketPage',
    'ContractPage',
    'Wallet',
    'WalletH5Page',
    'AccontPage',
])

function RouteContent({ router, props }) {
    useEffect(() => {
        if (!router.hideSplashOnMount) return
        hideNativeSplashOnce()
    }, [router.hideSplashOnMount])

    const content = <router.component {...props} />

    return router.useLayout ? <SafeArealayout>{content}</SafeArealayout> : content
}

function CustomHeader({ back, navigation, options, themeVars }) {
    const insets = useSafeAreaInsets()
    const title = typeof options.title === 'string' ? options.title : ''
    const headerTitle = options.headerTitle
    const headerLeft = options.headerLeft
    const headerRight = options.headerRight
    const backgroundColor = options.headerStyle?.backgroundColor ?? themeVars.bgColor
    const foregroundColor = options.headerTintColor ?? themeVars.colorText
    const leftContent = headerLeft ? (
        headerLeft({ tintColor: foregroundColor })
    ) : back ? (
        <Pressable
            onPress={() => navigation.goBack()}
            style={{
                paddingTop: 5,
                paddingRight: 8,
                justifyContent: 'center',
                alignItems: 'center',
            }}
        >
            <BackIcon fill={foregroundColor} />
        </Pressable>
    ) : (
        <View />
    )
    const rightContent = headerRight ? headerRight() : <View />

    return (
        <View
            style={{
                paddingTop: insets.top,
                backgroundColor,
                borderBottomWidth: 0,
            }}
        >
            <View
                style={{
                    height: 44,
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingHorizontal: 16,
                    position: 'relative',
                }}
            >
                <View
                    style={{
                        flex: 1,
                        alignItems: 'flex-start',
                        justifyContent: 'center',
                        zIndex: 1,
                    }}
                >
                    {leftContent}
                </View>
                <View
                    style={{
                        flex: 1,
                        alignItems: 'flex-end',
                        justifyContent: 'center',
                        zIndex: 1,
                    }}
                >
                    {rightContent}
                </View>
                <View
                    pointerEvents="none"
                    style={{
                        position: 'absolute',
                        left: 72,
                        right: 72,
                        top: 0,
                        bottom: 0,
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    {headerTitle ? (
                        headerTitle()
                    ) : (
                        <Text
                            numberOfLines={1}
                            style={{
                                color: foregroundColor,
                                fontSize: 20,
                                fontWeight: '500',
                                textAlign: 'center',
                            }}
                        >
                            {title}
                        </Text>
                    )}
                </View>
            </View>
        </View>
    )
}

export default function RootRouter() {
    const { t } = useTranslation()
    // 只订阅 theme：整块订阅 state.user 会让 resetAppSession 等动作无谓地重渲染整个导航树
    const theme = useSelector((state) => state.user.theme)
    const lastBackPressTimeRef = useRef(0)
    const [tradeRoutesActive, setTradeRoutesActive] = useState(false)

    const syncTradeRoutesActive = useCallback(() => {
        if (!navigationRef.isReady()) return
        setTradeRoutesActive(isTradeRealtimeRouteActive(navigationRef.getRootState()))
    }, [])

    useFavoriteMarketCacheRefresh()

    const isDark = theme === 'dark'
    const themeVars = isDark ? navigateTheme.dark : navigateTheme.light
    const baseTheme = isDark ? DarkTheme : DefaultTheme

    const themeLay = useMemo(() => {
        return {
            ...baseTheme,
            colors: {
                ...baseTheme.colors,
                background: themeVars.bgColor,
                text: themeVars.colorText,
            },
        }
    }, [isDark])

    const logOut = async () => {
        await forceLogoutToLogin()
    }
    useEffect(() => {
        emitter.on('logOut', logOut)
        return () => emitter.off('logOut', logOut)
    }, [])

    useEffect(() => {
        preloadServiceToken()
        initJPush()
    }, [])

    useEffect(() => {
        if (Platform.OS !== 'android') return

        const onBackPress = () => {
            if (!navigationRef.isReady()) return false

            const rootState = navigationRef.getRootState()
            const currentRootRoute = rootState?.routes?.[rootState.index ?? 0]
            const currentLeafRoute = navigationRef.getCurrentRoute()
            const isOnBottomTabsRoot = currentRootRoute?.name === 'BottomTabs'
            const isOnBottomTabRoute =
                isOnBottomTabsRoot && BOTTOM_TAB_ROUTES.has(currentLeafRoute?.name)

            // 位于导航栏下  安卓不可以返回
            if (isOnBottomTabRoute) {
                return true
            }

            if (webviewControl.canGoBack()) {
                webviewControl.goBack()
                return true
            }

            if (navigationRef.canGoBack()) {
                navigationRef.goBack()
                return true
            }

            const now = Date.now()
            const isDoublePress = now - lastBackPressTimeRef.current < 2000

            if (isDoublePress) {
                BackHandler.exitApp()
                return true
            }

            lastBackPressTimeRef.current = now
            ToastAndroid.show(t('exit_application'), ToastAndroid.SHORT)
            return true
        }

        const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress)
        return () => subscription.remove()
    }, [t])

    return (
        <View className="flex-1">
            <NavigationContainer
                ref={navigationRef}
                theme={themeLay}
                onReady={syncTradeRoutesActive}
                onStateChange={syncTradeRoutesActive}
            >
                <TradeRealtimeScope routesActive={tradeRoutesActive}>
                    <RootNavigator.Navigator
                        screenOptions={{
                            headerShown: false,
                        }}
                        // initialRouteName='Other'
                    >
                        {publicRoutes.map((router) => {
                            return (
                                <RootNavigator.Screen
                                    options={{
                                        header: ({ navigation, options, back }) => (
                                            <CustomHeader
                                                navigation={navigation}
                                                options={options}
                                                back={back}
                                                themeVars={themeVars}
                                            />
                                        ),
                                        headerBackVisible: false,
                                        headerBackButtonMenuEnabled: false,
                                        headerShadowVisible: false,
                                        headerShown: router.headerShown,
                                        headerLargeTitle: router.headerLargeTitle,
                                        headerBackTitle: '',
                                        headerBackButtonDisplayMode: 'minimal',
                                        headerTransparent: false,
                                        title: router.title !== undefined ? t(router.title) : '',
                                        headerStyle: {
                                            backgroundColor: themeVars.bgColor,
                                        },
                                        headerRight: router.headerRight,
                                        headerLeft: router.headerLeft
                                            ? router.headerLeft
                                            : ({ tintColor } = {}) => (
                                                  <Pressable
                                                      onPress={() => navigationRef.current.goBack()}
                                                      style={{
                                                          paddingTop: 5,
                                                          paddingRight: 8,
                                                          justifyContent: 'center',
                                                          alignItems: 'center',
                                                          //   backgroundColor: 'red',
                                                      }}
                                                  >
                                                      <BackIcon fill={tintColor} />
                                                  </Pressable>
                                              ),
                                        headerTitleAlign: 'center',
                                        presentation: router.presentation,
                                        animation: router.animation,
                                    }}
                                    key={router.routeName}
                                    name={router.routeName}
                                    // component={withNavigationThrottle(router.component)}
                                >
                                    {(props) => {
                                        return <RouteContent router={router} props={props} />
                                    }}
                                </RootNavigator.Screen>
                            )
                        })}
                    </RootNavigator.Navigator>
                </TradeRealtimeScope>
            </NavigationContainer>
        </View>
    )
}
