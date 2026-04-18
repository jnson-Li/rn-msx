// navigation/BottomTabs.js
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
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
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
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
function createTabStack(MainComponent) {
    const InnerStack = createNativeStackNavigator()
    return function TabStackScreen({ route }) {
        return (
            <InnerStack.Navigator screenOptions={{ headerShown: false }}>
                <InnerStack.Screen name="Main" initialParams={route?.params}>
                    {(props) => (
                        <MainComponent
                            {...props}
                            route={{
                                ...props.route,
                                // 每次切 tab 传入的新 params 要覆盖旧的 inner params
                                params: { ...props.route?.params, ...route?.params },
                            }}
                        />
                    )}
                </InnerStack.Screen>
            </InnerStack.Navigator>
        )
    }
}

const HomePageStack = createTabStack(HomePage)
const MarketPageStack = createTabStack(MarketPage)
const ContractPageStack = createTabStack(ContractPage)
const WalletStack = createTabStack(Wallet)
const AccontPageStack = createTabStack(AccontPage)

export default function BottomTabs() {
    const { t, i18n } = useTranslation()
    const Tab = createBottomTabNavigator()
    const insets = useSafeAreaInsets()
    const theme = useSelector((state) => state.user.theme)
    const walletH5TabBarHidden = useSelector((state) => state.globle.walletH5TabBarHidden)
    const { requireLogin } = useRequireLogin()
    const { withWalletH5Access } = useWalletH5Access()
    console.log('是否有虚拟导航栏:', insets.bottom)

    const tabLabelFontSize = proportionalFontScale(11)
    const tabLabelLineHeight = proportionalFontScale(15)
    const tabIconSize = proportionalScale(22)
    const contractIconSize = proportionalScale(22)
    const contractBubbleSize = proportionalScale(48)
    const contractProtrusionHeight = proportionalVerticalScale(TAB_BAR_PROTRUSION_HEIGHT)
    const tabBarHeight = proportionalVerticalScale(56)

    const getTabs = (t) => [
        {
            routename: 'HomePage',
            component: HomePageStack,
            title: t('tab_bar_text_home'),
            headerShown: false,
            activeIcon: HomeIconActive,
            inactiveIcon: HomeInActiveIcon,
            needLogin: false,
        },
        {
            routename: 'MarketPage',
            component: MarketPageStack,
            title: t('tab_bar_text_market'),
            headerShown: false,
            activeIcon: MarketActiveIcon,
            inactiveIcon: MarketInActiveIcon,
            needLogin: false,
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
            component: ContractPageStack,
            title: t('commonall_enterfield_btn_trade'),
            headerShown: false,
            activeIcon: DealActiveIcon,
            inactiveIcon: DealInActiveIcon,
            needLogin: false,
        },
        {
            routename: 'Wallet',
            component: WalletStack,
            title: t('commonall_enterfield_title_wallet'),
            headerShown: false,
            activeIcon: IntegralActiveIcon,
            inactiveIcon: IntegralInActiveIcon,
            needLogin: true,
        },
        {
            routename: 'AccontPage',
            component: AccontPageStack,
            title: t('tab_bar_text_property'),
            headerShown: false,
            activeIcon: AssetActiveIcon,
            inactiveIcon: AssetInActiveIcon,
            needLogin: true,
        },
    ]
    const tabs = useMemo(() => getTabs(t), [i18n.language])
    console.log('[ insets.bottom ] >', insets.bottom)

    return (
        <Tab.Navigator
            lazy={true} // 启用懒加载
            lazyPreloadDistance={1} // 预加载距离
            screenOptions={({ route }) => {
                const currentTab = tabs.find((tab) => tab.routename === route.name)
                const ActiveIcon = currentTab?.activeIcon
                const InactiveIcon = currentTab?.inactiveIcon
                return {
                    tabBarIcon: ({ focused, color, size }) => {
                        if (route.name === 'ContractPage') {
                            return (
                                <View
                                    style={{
                                        position: 'absolute',
                                        top: -contractProtrusionHeight,
                                        width: contractBubbleSize,
                                        height: contractBubbleSize,
                                        borderRadius: contractBubbleSize / 2,
                                        backgroundColor:
                                            theme === 'dark'
                                                ? focused
                                                    ? jsTheme[theme].colorTextGreen
                                                    : jsTheme[theme].colorText
                                                : jsTheme[theme].colorText,
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                    }}
                                >
                                    {focused ? (
                                        <ActiveIcon size={contractIconSize} />
                                    ) : (
                                        <InactiveIcon size={contractIconSize} />
                                    )}
                                </View>
                            )
                        } else {
                            return focused ? (
                                <ActiveIcon size={tabIconSize} />
                            ) : (
                                <InactiveIcon size={tabIconSize} />
                            )
                        }
                    },
                    tabBarStyle: walletH5TabBarHidden
                        ? {
                              display: 'none',
                              height: 0,
                              paddingBottom: 0,
                              backgroundColor: jsTheme[theme].bgColor,
                          }
                        : {
                              height: tabBarHeight + insets.bottom,
                              paddingBottom: insets.bottom,
                              backgroundColor: jsTheme[theme].bgColor,
                          },

                    tabBarButton: (props) => (
                        <ThrottlePressable
                            {...props}
                            android_ripple={{ color: 'transparent' }}
                            style={props.style}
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
                        tabBarLabel: ({ focused, color }) => (
                            <Text
                                style={{
                                    color: focused
                                        ? jsTheme[theme].btnBgColor //tabBarActiveColor
                                        : jsTheme[theme].colorTextSubtle,
                                    textAlign: 'center',
                                    flexWrap: 'wrap',
                                    width: 'auto',
                                    fontSize: tabLabelFontSize,
                                    lineHeight: tabLabelLineHeight,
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
