import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native'
import { publicRoutes } from './router-defintions'
import { jsTheme as navigateTheme } from '@/theme/jstheme'
import { useMemo } from 'react'
import SafeArealayout from '@/layout/safe-area-layout'
import { useSelector, useDispatch } from 'react-redux'
import { navigationRef } from './navigation'
import { Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import Login from '@/views/login'
import { authRouteList } from './model/auth'

export default function RootRouter() {
    const RootNavigator = createNativeStackNavigator()
    const { t, i18n } = useTranslation()
    const { theme, isLoggedIn } = useSelector((state) => state.user)

    const isDark = theme === 'dark'
    const themeVars = isDark ? navigateTheme.dark : navigateTheme.light
    const baseTheme = isDark ? DarkTheme : DefaultTheme

    const routers = isLoggedIn ? publicRoutes : authRouteList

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

    return (
        <View className="flex-1">
            <NavigationContainer ref={navigationRef} theme={themeLay}>
                <RootNavigator.Navigator
                    screenOptions={{
                        headerShown: false,
                    }}
                >
                    {routers.map((router) => {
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
                                    headerLeft: router.headerLeft,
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

function AuthStack() {
    const Stack = createNativeStackNavigator()
    const { t, i18n } = useTranslation()
    return (
        <Stack.Navigator>
            <Stack.Screen name="Login" component={Login} />
        </Stack.Navigator>
    )
}

function MainStack() {
    const RootNavigator = createNativeStackNavigator()
    const { t, i18n } = useTranslation()
    const { theme, isLoggedIn } = useSelector((state) => state.user)

    const isDark = theme === 'dark'
    const themeVars = isDark ? navigateTheme.dark : navigateTheme.light
    return (
        <RootNavigator.Navigator
            screenOptions={{
                headerShown: false,
            }}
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
                            title: router?.type == 't' ? t(router.title) : router.title,
                            headerStyle: {
                                backgroundColor: themeVars.bgColor,
                            },
                            headerRight: router.headerRight,
                            headerLeft: router.headerLeft,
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
    )
}
