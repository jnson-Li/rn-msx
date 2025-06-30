import BottomTabs from '@/navigation/bottom-tabs'
import { View, Text } from 'react-native'
import HomeDrawer from '@/views/home-drawer'

const Other = () => {
    return (
        <View>
            <Text>Other</Text>
        </View>
    )
}

export const publicRoutes = [
    {
        routeName: 'BottomTabs',
        component: BottomTabs,
        title: 'Tabs',
        headerShown: false,
        presentation: 'modal',
        useLayout: true,
    },
    {
        routeName: 'Other',
        component: Other,
        title: '其他',
        headerShown: true,
        presentation: 'card',
    },
    {
        routeName: 'HomeDrawer',
        component: HomeDrawer,
        title: '其他',
        headerShown: false,
        presentation: 'card',
    },
]
