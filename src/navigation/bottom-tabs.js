// navigation/BottomTabs.js
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import HomePage from '@/views/home'
import MarketPage from '@/views/market'
import DealPage from '@/views/tabbar/deal'
import ContractPage from '@/views/tabbar/contract'
import AccontPage from '@/views/tabbar/accont'
import { Text, Pressable } from 'react-native'
import Icon from '@/components/icon'
import { View } from 'native-base'

const Tab = createBottomTabNavigator()

export default function BottomTabs() {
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
        <Tab.Navigator
            screenOptions={({ route }) => {
                const currentTab = tabs.find((tab) => tab.routename === route.name)
                return {
                    tabBarIcon: ({ focused, color, size }) => {
                        return (
                            <Icon
                                size={size}
                                color={focused ? '--color-text' : '--color-text-inactive'}
                                icon={currentTab.icon}
                            />
                        )
                    },
                    tabBarActiveTintColor: '--color-text',
                    tabBarInactiveTintColor: '--color-text-inactive',
                    tabBarBackground: () => <View className="bg-[--bg-color] w-full h-full"></View>,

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
                    }}
                />
            ))}
        </Tab.Navigator>
    )
}
