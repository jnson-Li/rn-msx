// navigation/BottomTabs.js
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import HomePage from '@/views/home/HomePage'
import ContractPage from '@/views/contract'
import AccontPage from '@/views/accont'
import WalletH5Page from '@/views/wallet'
import Stonks100Details from '@/views/stonks100-details'
// import SpotStocks from '@/views/spot-stocks'
import MarketPage from '@/views/market'
import { useRef, useEffect, useMemo } from 'react'
import { Text, Pressable, View } from 'react-native'
import { jsTheme } from '@/theme/jstheme'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import News from '@/views/news'
import { emitter } from '@/utils/bus'
import { useState } from 'react'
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
    NewsActiveIcon,
    NewsInActiveIcon,
    DealActiveIcon,
    DealInActiveIcon,
} from '../assets/icon/tabs-icon'

export default function BottomTabs({ navigation }) {
    const { t, i18n } = useTranslation()
    const Tab = createBottomTabNavigator()
    const insets = useSafeAreaInsets()
    const theme = useSelector((state) => state.user.theme)
    const isLogin = useSelector((state) => state.user.isLoggedIn)
    const [tabBarHidden, setTabBarHidden] = useState(false)
    console.log('是否有虚拟导航栏:', insets.bottom)

    const CustomIcon = ({ name, size, color }) => (
        <Text style={{ fontFamily: 'iconfont', fontSize: size, color }}>
            {String.fromCharCode(parseInt(name, 16))}
        </Text>
    )

    const getTabs = (t) => [
        {
            routename: 'HomePage',
            component: HomePage,
            title: t('tab_bar_text_home'),
            headerShown: false,
            activeIcon: <HomeIconActive />,
            inactiveIcon: <HomeInActiveIcon />,
            needLogin: false,
        },
        // {
        //     routename: 'MarketPage',
        //     component: MarketPage,
        //     title: t('tab_bar_text_market'),
        //     headerShown: false,
        //     activeIcon: '\ue60a',
        //     inactiveIcon: '\ue60c',
        // },
        {
            routename: 'Stonks100Details',
            component: News,
            title: t('msx_news_tab_title'),
            headerShown: false,
            activeIcon: <NewsActiveIcon />,
            inactiveIcon: <NewsInActiveIcon />,
            needLogin: false,
        },
        {
            routename: 'ContractPage',
            component: ContractPage,
            title: t('tab_bar_text_contract'),
            headerShown: false,
            activeIcon: <DealActiveIcon />,
            inactiveIcon: <DealInActiveIcon />,
            needLogin: false,
        },
        {
            routename: 'WalletH5Page',
            component: WalletH5Page,
            title: t('commonall_enterfield_title_wallet'),
            headerShown: false,
            activeIcon: <IntegralActiveIcon />,
            inactiveIcon: <IntegralInActiveIcon />,
            needLogin: true,
        },
        {
            routename: 'AccontPage',
            component: AccontPage,
            title: t('tab_bar_text_property'),
            headerShown: false,
            activeIcon: <AssetActiveIcon />,
            inactiveIcon: <AssetInActiveIcon />,
            needLogin: true,
        },
    ]
    const tabs = useMemo(() => getTabs(t), [i18n.language])
    console.log('[ insets.bottom ] >', insets.bottom)

    // useEffect(() => {
    //     const handler = ({ hidden }) => {
    //         setTabBarHidden(Boolean(hidden))
    //     }
    //     emitter.on('H5_TABBAR_VISIBILITY', handler)
    //     return () => emitter.off('H5_TABBAR_VISIBILITY', handler)
    // }, [])

    return (
        <Tab.Navigator
            lazy={true} // 启用懒加载
            lazyPreloadDistance={1} // 预加载距离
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
                                        ? jsTheme[theme].colorTextGreen //tabBarActiveColor
                                        : jsTheme[theme].colorTextSubtle,
                                }}
                            >
                                {focused ? currentTab.activeIcon : currentTab.inactiveIcon}
                            </Text>
                        )
                    },
                    tabBarStyle: {
                        paddingBottom: insets.bottom,
                        backgroundColor: jsTheme[theme].bgColor,
                        // display: tabBarHidden ? 'none' : 'flex',
                    },

                    tabBarButton: (props) => (
                        <ThrottlePressable
                            {...props}
                            android_ripple={{ color: 'transparent' }}
                            style={props.style}
                            delay={800} // 限制点击间隔 (毫秒)
                            onPress={(e) => {
                                if (currentTab?.needLogin && !isLogin) {
                                    navigation.navigate('Login')
                                    return
                                }
                                props.onPress?.(e)
                            }}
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
                                        ? jsTheme[theme].btnBgColor //tabBarActiveColor
                                        : jsTheme[theme].colorTextSubtle,
                                    textAlign: 'center',
                                    flexWrap: 'wrap',
                                    width: 'auto',
                                    fontSize: 10,
                                    fontWeight: focused ? '500' : '400',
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
