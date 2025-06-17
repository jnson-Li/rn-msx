import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { NavigationContainer } from '@react-navigation/native'
import { publicRoutes } from './router-defintions'

const RootNavigator = createNativeStackNavigator()

export default function RootRouter() {
    return (
        <NavigationContainer>
            <RootNavigator.Navigator screenOptions={{ headerShown: false }}>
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
                                headerStyle: {
                                    // backgroundColor: '#25292e',
                                },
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
