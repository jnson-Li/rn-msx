import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native'
import { publicRoutes, GuideRoutes } from './router-defintions'
import { jsTheme as navigateTheme } from '@/theme/jstheme'
import { useMemo, useEffect } from 'react'
import SafeArealayout from '@/layout/safe-area-layout'
import { navigationRef } from './navigation'
import { Platform, View, TouchableOpacity, Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSelector, useDispatch } from 'react-redux'
import { emitter } from '@/utils/bus'
import { clearUser } from '@/store/slices/userslices'
import AsyncStorage from '@react-native-async-storage/async-storage'

import BackIcon from '@/assets/icon/BackIcon'
export default function RootRouter() {
    const RootNavigator = createNativeStackNavigator()
    const { t, i18n } = useTranslation()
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
                                }}
                                key={router.routeName}
                                name={router.routeName}
                                // component={withNavigationThrottle(router.component)}
                            >
                                {(props) => {
                                    return router.useLayout ? (
                                        <SafeArealayout>
                                            <router.component {...props} />
                                        </SafeArealayout>
                                    ) : (
                                        <router.component {...props} />
                                    )
                                }}
                            </RootNavigator.Screen>
                        )
                    })}
                </RootNavigator.Navigator>
            </NavigationContainer>
        </View>
    )
}
