import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native'
import { publicRoutes } from './router-defintions'
import { jsTheme as navigateTheme } from '@/theme/jstheme'
import { useMemo, useEffect } from 'react'
import SafeArealayout from '@/layout/safe-area-layout'
import { navigationRef } from './navigation'
import { hideNativeSplashOnce } from '@/utils/native-splash'
import { View, TouchableOpacity } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSelector, useDispatch } from 'react-redux'
import { emitter } from '@/utils/bus'
import { clearUser } from '@/store/slices/userslices'
import AsyncStorage from '@react-native-async-storage/async-storage'

import BackIcon from '@/assets/icon/BackIcon'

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
    const dispatch = useDispatch()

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
        dispatch(clearUser())
        await AsyncStorage.removeItem('token')
        navigationRef.reset({
            index: 0,
            routes: [{ name: 'Login' }],
        })
    }
    useEffect(() => {
        emitter.on('logOut', logOut)
        return () => emitter.off('logOut', logOut)
    }, [])

    return (
        <View className="flex-1 ">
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
