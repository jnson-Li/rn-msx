import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native'
import { publicRoutes } from './router-defintions'
import { jsTheme as navigateTheme } from '@/theme/jstheme'
import { useMemo, useEffect, useRef } from 'react'
import SafeArealayout from '@/layout/safe-area-layout'
import { navigationRef } from './navigation'
import { hideNativeSplashOnce } from '@/utils/native-splash'
import { BackHandler, Platform, ToastAndroid, View, TouchableOpacity } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { emitter } from '@/utils/bus'
import { clearSessionAndLogout } from '@/utils/logout'
import useFavoriteMarketCacheRefresh from '@/hooks/useFavoriteMarketCacheRefresh'
import { preloadServiceToken } from '@/utils/intercom'

import BackIcon from '@/assets/icon/BackIcon'

const HOME_TAB_ROUTE = 'HomePage'
const BOTTOM_TAB_ROUTES = new Set([
    'HomePage',
    'MarketPage',
    'ContractPage',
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

export default function RootRouter() {
    const RootNavigator = createNativeStackNavigator()
    const { t } = useTranslation()
    const { theme } = useSelector((state) => state.user)
    const lastBackPressTimeRef = useRef(0)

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
        await clearSessionAndLogout()
        navigationRef.reset({
            index: 0,
            routes: [{ name: 'Login' }],
        })
    }
    useEffect(() => {
        emitter.on('logOut', logOut)
        return () => emitter.off('logOut', logOut)
    }, [])

    useEffect(() => {
        preloadServiceToken()
    }, [])

    useEffect(() => {
        if (Platform.OS !== 'android') return

        const onBackPress = () => {
            if (!navigationRef.isReady()) return false

            const rootState = navigationRef.getRootState()
            const currentRootRoute = rootState?.routes?.[rootState.index ?? 0]
            const currentLeafRoute = navigationRef.getCurrentRoute()
            const isOnBottomTabsRoot = currentRootRoute?.name === 'BottomTabs'
            const isOnNonHomeBottomTab =
                isOnBottomTabsRoot &&
                BOTTOM_TAB_ROUTES.has(currentLeafRoute?.name) &&
                currentLeafRoute?.name !== HOME_TAB_ROUTE

            if (isOnNonHomeBottomTab) {
                navigationRef.navigate('BottomTabs', { screen: HOME_TAB_ROUTE })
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
            <NavigationContainer ref={navigationRef} theme={themeLay}>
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
                                        : () => (
                                              <TouchableOpacity
                                                  onPress={() => navigationRef.current.goBack()}
                                                  style={{
                                                      paddingTop: 5,
                                                      paddingRight: 8,
                                                      justifyContent: 'center',
                                                      alignItems: 'center',
                                                      // backgroundColor: 'red'
                                                  }}
                                              >
                                                  <BackIcon />
                                              </TouchableOpacity>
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
            </NavigationContainer>
        </View>
    )
}
