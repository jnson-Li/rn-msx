import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native'
import { publicRoutes } from './router-defintions'
import { jsTheme as navigateTheme } from '@/theme/jstheme'
import { useMemo } from 'react'
import SafeArealayout from '@/layout/safe-area-layout'
import { useSelector, useDispatch } from 'react-redux'
import { navigationRef } from './navigation'
import {
    Text,
    View,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    Dimensions,
} from 'react-native'

export default function RootRouter() {
    const RootNavigator = createNativeStackNavigator()
    const themeApp = useSelector((state) => state.user.theme)

    const isDark = themeApp === 'dark'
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
        <View className="flex-1">
            <NavigationContainer ref={navigationRef} theme={theme}>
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
                                    // headerTransparent: true,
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
