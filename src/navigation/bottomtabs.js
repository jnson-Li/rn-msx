// navigation/BottomTabs.js
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import Main from '@/views/market'
import Follow from '@/views/follow'
import { Ionicons } from '@expo/vector-icons'

const Tab = createBottomTabNavigator()

export default function BottomTabs() {
    const tabs = [
        {
            routename: 'Main',
            component: Main,
            title: '首页',
            headerShown: false,
            icon: {
                active: 'home',
                inactive: 'home-outline',
            },
        },
        {
            routename: 'Follow',
            component: Follow,
            title: '关注',
            headerShown: false,
            icon: {
                active: 'heart',
                inactive: 'heart-outline',
            },
        },
    ]
    return (
        <Tab.Navigator
            screenOptions={({ route }) => {
                const currentTab = tabs.find((tab) => tab.routename === route.name)
                return {
                    tabBarIcon: ({ focused, color, size }) => {
                        const iconName = focused ? currentTab.icon.active : currentTab.icon.inactive
                        return <Ionicons name={iconName} size={size} color={color} />
                    },
                    tabBarActiveTintColor: '#007aff',
                    tabBarInactiveTintColor: 'gray',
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
