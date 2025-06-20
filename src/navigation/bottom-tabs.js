// navigation/BottomTabs.js
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import HomePage from '@/views/home'
import MarketPage from '@/views/market'
import DealPage from '@/views/tabbar/deal'
import ContractPage from '@/views/tabbar/contract'
import AccontPage from '@/views/tabbar/accont'
import Follow from '../views/follow'
import { Text, Pressable } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { jsTheme } from '@/theme/jstheme'
import { t } from 'i18next'
import { useSelector } from 'react-redux'

export default function BottomTabs() {
    const Tab = createBottomTabNavigator()
    const theme = useSelector((state) => state.user.theme)
    console.log('themeAppbottomTabs', theme)

    const tabs = [
        {
            routename: 'HomePage',
            component: HomePage,
            title: '首页',
            headerShown: false,
            icon: '\ue606',
        },
        {
            routename: 'MarketPage',
            component: MarketPage,
            title: '关注',
            headerShown: false,
            icon: '\ue646',
        },
        {
            routename: 'DealPage',
            component: DealPage,
            title: '交易',
            headerShown: false,
            icon: '\ue665',
        },
        {
            routename: 'ContractPage',
            component: ContractPage,
            title: '合约',
            headerShown: false,
            icon: '\ue64c',
        },
        {
            routename: 'AccontPage',
            component: AccontPage,
            title: '账户',
            headerShown: false,
            icon: '\ue63f',
        },
    ]

    return (
        <SafeAreaProvider>
            <Tab.Navigator
                screenOptions={({ route }) => {
                    const currentTab = tabs.find((tab) => tab.routename === route.name)
                    return {
                        tabBarIcon: ({ focused, color, size }) => {
                            return (
                                <Text
                                    style={{
                                        fontFamily: 'iconfont',
                                        fontSize: size,
                                        color: focused
                                            ? jsTheme[theme].tabBarActiveColor
                                            : jsTheme[theme].tabBarInactiveColor,
                                        // '#007aff' : '#25435F's
                                    }}
                                >
                                    {currentTab.icon}
                                </Text>
                            )
                        },
                        tabBarActiveTintColor: jsTheme[theme].tabBarActiveColor,
                        tabBarInactiveTintColor: jsTheme[theme].tabBarInactiveColor,
                        // tabBarStyle: {
                        //     backgroundColor: '#25292e',
                        // },
                        tabBarButton: (props) => (
                            <Pressable
                                {...props}
                                android_ripple={{ color: 'transparent' }}
                                style={props.style}
                            />
                        ),
                    }
                }}
            >
                {tabs.map((tab) => (
                    <Tab.Screen
                        key={tab.routename}
                        name={tab.routename}
                        component={tab.component}
                        options={{
                            title: tab.title,
                            headerShown: tab.headerShown,
                            tabBarStyle: {
                                // backgroundColor: '#25292e',
                            },
                        }}
                    />
                ))}
            </Tab.Navigator>
        </SafeAreaProvider>
    )
}
