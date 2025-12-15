// navigation/BottomTabs.js
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import HomePage from '@/views/home'
import ContractPage from '@/views/contract'
import AccontPage from '@/views/accont'
import Stonks100Details from '@/views/stonks100-details'
import SpotStocks from '@/views/spot-stocks'

import { useRef, useEffect, useMemo } from 'react'
import { Text, Pressable, View } from 'react-native'
import { jsTheme } from '@/theme/jstheme'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import {
    HomeIconActive,
    HomeInActiveIcon,
    AssetActiveIcon,
    AssetInActiveIcon,
    ContractIconActive,
    ContractIconInActive,
    IntegralActiveIcon,
    IntegralInActiveIcon,
    SpotIconActive,
    SpotIconInActive,
    BankCardIcon,
    UserActiveIcon,
    UserInActiveIcon,
} from '../assets/icon/tabs-icon'

export default function BottomTabs({ navigation }) {
    const { t, i18n } = useTranslation()
    const Tab = createBottomTabNavigator()
    const insets = useSafeAreaInsets()
    const theme = useSelector((state) => state.user.theme)

    console.log('是否有虚拟导航栏:', insets.bottom)
    const getTabs = (t) => [
        {
            routename: 'HomePage',
            component: HomePage,
            title: t('tab_bar_text_home'),
            headerShown: false,
            activeIcon: <HomeIconActive />,
            inactiveIcon: <HomeInActiveIcon />,
        },
        {
            routename: 'SpotStocks',
            component: SpotStocks,
            title: t('dela_spot'),
            headerShown: false,
            activeIcon: <SpotIconActive />,
            inactiveIcon: <SpotIconInActive />,
        },
        {
            routename: 'Stonks100Details',
            component: Stonks100Details,
            title: t('tab_bar_text_deal'),
            headerShown: false,
            activeIcon: <BankCardIcon />,
            inactiveIcon: <BankCardIcon />,
        },
        {
            routename: 'ContractPage',
            component: ContractPage,
            title: t('tab_bar_text_contract'),
            headerShown: false,
            activeIcon: <ContractIconActive />,
            inactiveIcon: <ContractIconInActive />,
        },
        {
            routename: 'AccontPage',
            component: AccontPage,
            title: t('tab_bar_text_property'),
            headerShown: false,
            activeIcon: <UserActiveIcon />,
            inactiveIcon: <UserInActiveIcon />,
        },
    ]
    const tabs = useMemo(() => getTabs(t), [i18n.language])

    return (
        <Tab.Navigator
            lazy={true} // 启用懒加载
            lazyPreloadDistance={1} // 预加载距离
            screenOptions={({ route }) => {
                const currentTab = tabs.find((tab) => tab.routename === route.name)
                return {
                    tabBarIcon: ({ focused, color, size }) => {
                        if (route.name === 'Stonks100Details') {
                            return (
                                <View
                                    style={{
                                        position: 'absolute',
                                        top: -24,
                                        width: 44,
                                        height: 44,
                                        borderRadius: 30,
                                        backgroundColor: jsTheme[theme].bgColor,
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        backgroundColor: jsTheme[theme].colorText,
                                    }}
                                >
                                    {currentTab.activeIcon}
                                </View>
                            )
                        } else {
                            return focused ? currentTab.activeIcon : currentTab.inactiveIcon
                        }
                    },
                    tabBarStyle: {
                        height: 66 + insets.bottom,
                        backgroundColor: jsTheme[theme].bgColor,
                    },

                    tabBarButton: (props) => (
                        <ThrottlePressable
                            {...props}
                            android_ripple={{ color: 'transparent' }}
                            style={props.style}
                            delay={800} // 限制点击间隔 (毫秒)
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
                        headerShown: tab.headerShown,
                        tabBarLabel: ({ focused, color }) => (
                            <Text
                                style={{
                                    color: focused
                                        ? jsTheme[theme].tabBarActiveColor
                                        : jsTheme[theme].colorTextSubtle,
                                    textAlign: 'center',
                                    flexWrap: 'wrap',
                                    width: 'auto',
                                    fontSize: 10,
                                    fontWeight: focused ? '600' : '400',
                                }}
                            >
                                {tab.title}
                            </Text>
                        ),
                    }}
                />
            ))}
        </Tab.Navigator>
    )
}
function ThrottlePressable({ onPress, delay = 800, ...props }) {
    const lastPress = useRef(0)

    const handlePress = (e) => {
        const now = Date.now()
        if (now - lastPress.current > delay) {
            lastPress.current = now
            onPress?.(e)
        }
        // 否则不触发
    }

    return <Pressable {...props} onPress={handlePress} />
}
