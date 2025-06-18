import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native'
import { publicRoutes } from './router-defintions'
import { jsTheme as navigateTheme } from '@/theme/jstheme'
import { useTheme } from '@/hooks/useTheme'
import { useMemo } from 'react'

export default function RootRouter() {
    const RootNavigator = createNativeStackNavigator()
    const isDark = useTheme().theme === 'dark'
    const themeVars = isDark ? navigateTheme.dark : navigateTheme.light
    const baseTheme = isDark ? DarkTheme : DefaultTheme

    const theme = useMemo(() => {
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
        <NavigationContainer theme={theme}>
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
                                headerBackTitleVisible: false,
                                title: router.title,
                                headerRight: router.headerRight,
                                headerLeft: router.headerLeft,
                                headerTitleAlign: 'center',
                                presentation: router.presentation,

                                headerShadowVisible: false,
                            }}
                            key={router.routeName}
                            name={router.routeName}
                            // component={withNavigationThrottle(router.component)}
                            component={router.component}
                        />
                    )
                })}
            </RootNavigator.Navigator>
        </NavigationContainer>
    )
}
