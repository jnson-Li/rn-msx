// navigation/BottomTabs.js
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import HomePage from '@/views/home'
import ContractPage from '@/views/contract'
import AccontPage from '@/views/accont'
import Wallet from '@/views/wallet'
// import SpotStocks from '@/views/spot-stocks'
import { useRef, useMemo } from 'react'
import { Text, Pressable, View } from 'react-native'
import { jsTheme } from '@/theme/jstheme'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import MarketPage from '@/views/market'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import { useWalletH5Access } from '@/hooks/useWalletH5Access'
import { TAB_BAR_PROTRUSION_HEIGHT } from '@/navigation/tab-bar-constants'
import {
    HomeIconActive,
    HomeInActiveIcon,
    AssetActiveIcon,
    AssetInActiveIcon,
    MarketActiveIcon,
    MarketInActiveIcon,
    IntegralActiveIcon,
    IntegralInActiveIcon,
    NewsActiveIcon,
    NewsInActiveIcon,
    DealActiveIcon,
    DealInActiveIcon,
    SpotIconActive,
    SpotIconInActive,
} from '../assets/icon/tabs-icon'

export default function BottomTabs() {
    const { t, i18n } = useTranslation()
    const Tab = createBottomTabNavigator()
    const insets = useSafeAreaInsets()
    const theme = useSelector((state) => state.user.theme)
    const { requireLogin } = useRequireLogin()
    const { withWalletH5Access } = useWalletH5Access()
    console.log('是否有虚拟导航栏:', insets.bottom)

    const getTabs = (t) => [
        {
            routename: 'HomePage',
            component: HomePage,
            title: t('tab_bar_text_home'),
            headerShown: false,
            activeIcon: <HomeIconActive />,
            inactiveIcon: <HomeInActiveIcon />,
            needLogin: false,
            isCenter: false,
        },
        {
            routename: 'MarketPage',
            component: MarketPage,
            title: t('tab_bar_text_market'),
            headerShown: false,
            activeIcon: <MarketActiveIcon />,
            inactiveIcon: <MarketInActiveIcon />,
            needLogin: false,
            isCenter: false,
        },
        // {
        //     routename: 'Stonks100Details',
        //     component: News,
        //     title: t('msx_news_tab_title'),
        //     headerShown: false,
        //     activeIcon: <NewsActiveIcon />,
        //     inactiveIcon: <NewsInActiveIcon />,
        //     needLogin: false,
        // },
        {
            routename: 'ContractPage',
            component: ContractPage,
            title: t('tab_bar_text_deal'),
            headerShown: false,
            activeIcon: <DealActiveIcon fill={jsTheme[theme].bgColor} />,
            inactiveIcon: <DealInActiveIcon fill={jsTheme[theme].bgColor} />,
            needLogin: false,
            isCenter: true,
        },
        {
            routename: 'Wallet',
            component: Wallet,
            title: t('commonall_enterfield_title_wallet'),
            headerShown: false,
            activeIcon: <IntegralActiveIcon />,
            inactiveIcon: <IntegralInActiveIcon />,
            needLogin: true,
            isCenter: false,
        },
        {
            routename: 'AccontPage',
            component: AccontPage,
            title: t('tab_bar_text_property'),
            headerShown: false,
            activeIcon: <AssetActiveIcon />,
            inactiveIcon: <AssetInActiveIcon />,
            needLogin: true,
            isCenter: false,
        },
    ]
    const tabs = useMemo(() => getTabs(t), [i18n.language])

    const centerTabRouteName = tabs.find((tab) => tab.isCenter)?.routename

    console.log('[ insets.bottom ] >', insets.bottom)

    return (
        <Tab.Navigator
            lazy={true} // 启用懒加载
            lazyPreloadDistance={1} // 预加载距离
            screenOptions={({ route }) => {
                const currentTab = tabs.find((tab) => tab.routename === route.name)
                const isCenterTab = route.name === centerTabRouteName
                return {
                    tabBarIcon: ({ focused, color, size }) => {
                        if (isCenterTab) {
                            return (
                                <View
                                    style={{
                                        width: 48,
                                        height: 48,
                                        borderRadius: 24,
                                        marginTop: -10,
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        backgroundColor: focused
                                            ? jsTheme[theme].btnBgColor
                                            : jsTheme[theme].colorText,
                                    }}
                                >
                                    {focused ? currentTab.activeIcon : currentTab.inactiveIcon}
                                </View>
                            )
                        }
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
                        height: 48 + insets.bottom,
                    },

                    tabBarButton: (props) => (
                        <ThrottlePressable
                            {...props}
                            android_ripple={{ color: 'transparent' }}
                            style={[
                                props.style,
                                isCenterTab
                                    ? {
                                          marginTop: -10,
                                      }
                                    : null,
                            ]}
                            delay={800} // 限制点击间隔 (毫秒)
                            onPress={(e) => {
                                if (!currentTab?.needLogin) {
                                    props.onPress?.(e)
                                    return
                                }

                                // if (currentTab?.routename === 'WalletH5Page') {
                                //     withWalletH5Access(() => props.onPress?.(e))
                                //     return
                                // }

                                requireLogin(() => props.onPress?.(e), {
                                    stack: currentTab.routename,
                                })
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
                        tabBarLabelStyle:
                            tab.routename === centerTabRouteName
                                ? {
                                      display: 'none',
                                  }
                                : undefined,
                        tabBarLabel: ({ focused, color }) => (
                            <Text
                                style={{
                                    color: focused
                                        ? jsTheme[theme].btnBgColor //tabBarActiveColor
                                        : jsTheme[theme].colorTextSubtle,
                                    textAlign: 'center',
                                    flexWrap: 'wrap',
                                    width: 'auto',
                                    marginTop: tab.routename === centerTabRouteName ? 10 : 0,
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
