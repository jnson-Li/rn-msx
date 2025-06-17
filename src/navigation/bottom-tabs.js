// navigation/BottomTabs.js
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import HomePage from '@/views/tabbar/home-page'
import MarketPage from '@/views/market'
import DealPage from '@/views/tabbar/deal'
import ContractPage from '@/views/tabbar/contract'
import AccontPage from '@/views/tabbar/accont'
import { Ionicons } from '@expo/vector-icons'
import HomeIcon from '@/components/icon/custom/home'
import MarketIcon from '@/components/icon/custom/market'
import AccontIcon from '@/components/icon/custom/accont'
import { Box } from 'native-base'

const Tab = createBottomTabNavigator()

export default function BottomTabs() {
    const tabs = [
        {
            routename: 'HomePage',
            component: HomePage,
            title: '首页',
            headerShown: false,
            // icon: {
            //     active: 'home',
            //     inactive: 'home-outline',
            // },
        },
        {
            routename: 'MarketPage',
            component: MarketPage,
            title: '关注',
            headerShown: false,
        },
        {
            routename: 'DealPage',
            component: DealPage,
            title: '交易',
            headerShown: false,
        },
        {
            routename: 'ContractPage',
            component: ContractPage,
            title: '合约',
            headerShown: false,
        },
        {
            routename: 'AccontPage',
            component: AccontPage,
            title: '账户',
            headerShown: false,
        },
    ]
    return (
        <Tab.Navigator
            screenOptions={({ route }) => {
                const currentTab = tabs.find((tab) => tab.routename === route.name)
                return {
                    tabBarIcon: ({ focused, color, size }) => {
                        // const iconName = focused ? currentTab.icon.active : currentTab.icon.inactive
                        let TabIcon = Box
                        if (route.name === 'HomePage') {
                            TabIcon = HomeIcon
                        } else if (route.name === 'MarketPage') {
                            TabIcon = MarketIcon
                        } else if (route.name === 'DealPage') {
                            TabIcon = MarketIcon
                        } else if (route.name === 'ContractPage') {
                            TabIcon = MarketIcon
                        } else if (route.name === 'AccontPage') {
                            TabIcon = AccontIcon
                        }

                        return <TabIcon size={size} color={focused ? '#007aff' : '#25435F'} />
                    },
                    tabBarActiveTintColor: '#007aff',
                    tabBarInactiveTintColor: '#25435F',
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
