// navigation/BottomTabs.js
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import HomePage from '@/views/home'
import TradePage from '@/views/trade'
import ContractPage from '@/views/contract'
import AccontPage from '@/views/accont'
import Wallet from '@/views/wallet'
// import SpotStocks from '@/views/spot-stocks'
import { useEffect, useRef, useMemo, useState } from 'react'
import { Text, Pressable, View } from 'react-native'
import LottieView from 'lottie-react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { jsTheme } from '@/theme/jstheme'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import MarketPage from '@/views/market'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import {
    getScaledTabBarBaseHeight,
    getScaledTabBarProtrusionHeight,
} from '@/navigation/tab-bar-constants'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import GlobalIpRestrictionGuard from '@/components/GlobalIpRestrictionGuard'
import ResourcePositionProvider from '@/features/resource-position/context/ResourcePositionProvider'

const TAB_HOVER_ANIMATIONS = {
    HomePage: {
        dark: require('../assets/icon/tab_animation/Dark/MSX_Hover/MSX_Hover.json'),
        light: require('../assets/icon/tab_animation/Light/MSX_hover/MSX_hover.json'),
    },
    MarketPage: {
        dark: require('../assets/icon/tab_animation/Dark/Market_Hover/Market_Hover.json'),
        light: require('../assets/icon/tab_animation/Light/Market_hover/Market_hover.json'),
    },
    ContractPage: {
        dark: require('../assets/icon/tab_animation/Dark/Trade_Hover/Trade_Hover.json'),
        light: require('../assets/icon/tab_animation/Light/Trade_hover/Trade_hover.json'),
    },
    Wallet: {
        dark: require('../assets/icon/tab_animation/Dark/Wallet_Hover/Wallet_Hover.json'),
        light: require('../assets/icon/tab_animation/Light/wallet_hover/wallet_hover.json'),
    },
    AccontPage: {
        dark: require('../assets/icon/tab_animation/Dark/Asset__Hover/Asset__Hover.json'),
        light: require('../assets/icon/tab_animation/Light/Asset_hover/Asset_hover.json'),
    },
}

const TAB_NORMAL_ANIMATIONS = {
    HomePage: {
        dark: require('../assets/icon/tab_animation/Dark/MSX_Normal/MSX_Normal.json'),
        light: require('../assets/icon/tab_animation/Light/MSX_Normal/data.json'),
    },
    MarketPage: {
        dark: require('../assets/icon/tab_animation/Dark/Market_Normal/Market_Normal.json'),
        light: require('../assets/icon/tab_animation/Light/Market_Normal/data.json'),
    },
    ContractPage: {
        dark: require('../assets/icon/tab_animation/Dark/Trade_Normal/data.json'),
        light: require('../assets/icon/tab_animation/Light/Trade_Normal/Trade_Normal.json'),
    },
    Wallet: {
        dark: require('../assets/icon/tab_animation/Dark/Wallet_Normal/data.json'),
        light: require('../assets/icon/tab_animation/Light/Wallet_Normal/data.json'),
    },
    AccontPage: {
        dark: require('../assets/icon/tab_animation/Dark/Asset__Normal/Asset__Normal.json'),
        light: require('../assets/icon/tab_animation/Light/Asset_Normal/data.json'),
    },
}

export default function BottomTabs() {
    const { t, i18n } = useTranslation()
    const Tab = createBottomTabNavigator()
    const insets = useSafeAreaInsets()
    const theme = useSelector((state) => state.user.theme)
    const walletH5TabBarHidden = useSelector((state) => state.globle.walletH5TabBarHidden)
    const { requireLogin } = useRequireLogin()

    const tabLabelFontSize = proportionalFontScale(11)
    const tabLabelLineHeight = proportionalFontScale(15)
    const regularTabIconHeight = proportionalVerticalScale(24)
    const contractBubbleSize = proportionalScale(44)
    const contractProtrusionHeight = getScaledTabBarProtrusionHeight()
    const tabBarHeight = getScaledTabBarBaseHeight()

    const getTabs = (t) => [
        {
            routename: 'HomePage',
            component: HomePage,
            title: 'MSX',
            headerShown: false,
            needLogin: false,
        },
        {
            routename: 'MarketPage',
            component: MarketPage,
            title: t('tab_bar_text_market'),
            headerShown: false,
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
            component: TradePage, // TradePage ContractPage
            title: t('commonall_enterfield_btn_trade'),
            headerShown: false,
            needLogin: false,
        },
        {
            routename: 'Wallet',
            component: Wallet,
            title: t('commonall_enterfield_title_wallet'),
            headerShown: false,
            needLogin: true,
        },
        {
            routename: 'AccontPage',
            component: AccontPage,
            title: t('tab_bar_text_property'),
            headerShown: false,
            needLogin: true,
        },
    ]
    const tabs = useMemo(() => getTabs(t), [i18n.language])

    return (
        <>
            <GlobalIpRestrictionGuard />
            {/* 站内资源位：只维护展示历史与列表缓存，不渲染 UI */}
            <ResourcePositionProvider />
            <Tab.Navigator
                lazy={true} // 启用懒加载
                lazyPreloadDistance={1} // 预加载距离
                tabBar={(props) => (
                    <CustomTabBar
                        {...props}
                        tabs={tabs}
                        theme={theme}
                        requireLogin={requireLogin}
                        hidden={walletH5TabBarHidden}
                        insetsBottom={insets.bottom}
                        tabBarHeight={tabBarHeight}
                        tabLabelFontSize={tabLabelFontSize}
                        tabLabelLineHeight={tabLabelLineHeight}
                        regularTabIconHeight={regularTabIconHeight}
                        contractBubbleSize={contractBubbleSize}
                        contractProtrusionHeight={contractProtrusionHeight}
                    />
                )}
            >
                {tabs.map((tab) => (
                    <Tab.Screen
                        key={tab.routename}
                        name={tab.routename}
                        component={tab.component}
                        options={{
                            headerShown: tab.headerShown,
                        }}
                    />
                ))}
            </Tab.Navigator>
        </>
    )
}

function CustomTabBar({
    state,
    navigation,
    tabs,
    theme,
    requireLogin,
    hidden,
    insetsBottom,
    tabBarHeight,
    tabLabelFontSize,
    tabLabelLineHeight,
    regularTabIconHeight,
    contractBubbleSize,
    contractProtrusionHeight,
}) {
    if (hidden) return null

    return (
        <View
            style={{
                height: tabBarHeight + insetsBottom,
                paddingBottom: insetsBottom,
                backgroundColor: jsTheme[theme].bgColor,
                flexDirection: 'row',
                alignItems: 'flex-start',
                position: 'relative',
                overflow: 'visible',
            }}
        >
            <LinearGradient
                pointerEvents="none"
                colors={[
                    'rgba(193, 193, 193, 0.05)',
                    'rgba(193, 193, 193, 0.50)',
                    'rgba(193, 193, 193, 0.05)',
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{
                    position: 'absolute',
                    top: 0,
                    right: 0,
                    width: '100%',
                    height: 1,
                }}
            />
            {state.routes.map((route, index) => {
                const currentTab = tabs.find((tab) => tab.routename === route.name)
                const focused = state.index === index

                if (!currentTab) return null

                return (
                    <TabBarItem
                        key={route.key}
                        route={route}
                        focused={focused}
                        currentTab={currentTab}
                        theme={theme}
                        navigation={navigation}
                        requireLogin={requireLogin}
                        tabBarHeight={tabBarHeight}
                        tabLabelFontSize={tabLabelFontSize}
                        tabLabelLineHeight={tabLabelLineHeight}
                        regularTabIconHeight={regularTabIconHeight}
                        contractBubbleSize={contractBubbleSize}
                        contractProtrusionHeight={contractProtrusionHeight}
                    />
                )
            })}
        </View>
    )
}

function TabBarItem({
    route,
    focused,
    currentTab,
    theme,
    navigation,
    requireLogin,
    tabBarHeight,
    tabLabelFontSize,
    tabLabelLineHeight,
    regularTabIconHeight,
    contractBubbleSize,
    contractProtrusionHeight,
}) {
    const isContractTab = route.name === 'ContractPage'
    const previousFocusedRef = useRef(focused)
    const previousThemeRef = useRef(theme)
    const [playContractNormalAnimation, setPlayContractNormalAnimation] = useState(false)
    const animationSource = TAB_HOVER_ANIMATIONS[route.name]?.[theme === 'light' ? 'light' : 'dark']
    const normalAnimationSource =
        TAB_NORMAL_ANIMATIONS[route.name]?.[theme === 'light' ? 'light' : 'dark']
    const isThemeChanged = previousThemeRef.current !== theme
    const shouldPlayNormalAnimation = isContractTab && playContractNormalAnimation

    useEffect(() => {
        const wasFocused = previousFocusedRef.current
        const themeChanged = previousThemeRef.current !== theme

        if (isContractTab) {
            if (!themeChanged && wasFocused && !focused) {
                setPlayContractNormalAnimation(true)
            } else if (focused || themeChanged) {
                setPlayContractNormalAnimation(false)
            }
        }

        previousFocusedRef.current = focused
        previousThemeRef.current = theme
    }, [focused, isContractTab, theme])

    const handlePress = () => {
        const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
        })

        if (event.defaultPrevented) return

        const navigate = () => {
            if (!focused) {
                navigation.navigate(route.name)
            }
        }

        if (!currentTab.needLogin) {
            navigate()
            return
        }

        requireLogin(navigate, {
            stack: currentTab.routename,
        })
    }

    return (
        <ThrottlePressable
            android_ripple={{ color: 'transparent' }}
            delay={800}
            onPress={handlePress}
            style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: isContractTab ? 'flex-start' : 'center',
                paddingTop: proportionalVerticalScale(4),
                zIndex: 2,
            }}
        >
            {isContractTab ? (
                <View
                    style={{
                        width: '100%',
                        alignItems: 'center',
                        paddingTop: proportionalVerticalScale(2),
                    }}
                >
                    <View
                        style={{
                            marginTop: -contractProtrusionHeight,
                            width: contractBubbleSize,
                            height: contractBubbleSize,
                            borderRadius: contractBubbleSize / 2,
                            justifyContent: 'center',
                            alignItems: 'center',
                            zIndex: 3,
                        }}
                    >
                        <TabIcon
                            focused={focused}
                            animationSource={animationSource}
                            normalAnimationSource={normalAnimationSource}
                            playNormalAnimation={shouldPlayNormalAnimation}
                            onNormalAnimationFinish={() => setPlayContractNormalAnimation(false)}
                            initialNormalProgress={1}
                            resetKey={theme}
                            width={contractBubbleSize}
                            height={contractBubbleSize}
                        />
                    </View>
                    <Text
                        style={{
                            color: focused
                                ? jsTheme[theme].btnBgColor
                                : jsTheme[theme].colorTextSubtle,
                            textAlign: 'center',
                            width: '100%',
                            fontSize: tabLabelFontSize,
                            lineHeight: tabLabelLineHeight,
                            fontWeight: focused ? '500' : '400',
                            marginTop: proportionalVerticalScale(4),
                        }}
                    >
                        {currentTab.title}
                    </Text>
                </View>
            ) : (
                <>
                    <TabIcon
                        focused={focused}
                        animationSource={animationSource}
                        normalAnimationSource={normalAnimationSource}
                        playNormalAnimation={false}
                        onNormalAnimationFinish={undefined}
                        initialNormalProgress={0}
                        resetKey={theme}
                        width="100%"
                        height={regularTabIconHeight}
                    />

                    <Text
                        style={{
                            color: focused
                                ? jsTheme[theme].btnBgColor
                                : jsTheme[theme].colorTextSubtle,
                            textAlign: 'center',
                            flexWrap: 'wrap',
                            width: '100%',
                            fontSize: tabLabelFontSize,
                            lineHeight: tabLabelLineHeight,
                            fontWeight: focused ? '500' : '400',
                            marginTop: proportionalVerticalScale(1),
                        }}
                    >
                        {currentTab.title}
                    </Text>
                </>
            )}
        </ThrottlePressable>
    )
}

function TabIcon({
    focused,
    animationSource,
    normalAnimationSource,
    playNormalAnimation,
    onNormalAnimationFinish,
    initialNormalProgress = 0,
    resetKey,
    width,
    height,
}) {
    const animationRef = useRef(null)
    const hasPlayedRef = useRef(false)
    const previousResetKeyRef = useRef(resetKey)
    const isResetChanged = previousResetKeyRef.current !== resetKey
    const isInitialNormalFrame = !hasPlayedRef.current || isResetChanged

    useEffect(() => {
        if (!isResetChanged) return

        hasPlayedRef.current = false
        previousResetKeyRef.current = resetKey
    }, [isResetChanged, resetKey])

    useEffect(() => {
        if (!focused || !animationSource) return

        const frame = requestAnimationFrame(() => {
            hasPlayedRef.current = true
            animationRef.current?.reset()
            animationRef.current?.play()
        })

        return () => cancelAnimationFrame(frame)
    }, [animationSource, focused])

    useEffect(() => {
        if (focused || !playNormalAnimation || !normalAnimationSource) return

        const frame = requestAnimationFrame(() => {
            hasPlayedRef.current = true
            animationRef.current?.reset()
            animationRef.current?.play()
        })

        return () => cancelAnimationFrame(frame)
    }, [focused, normalAnimationSource, playNormalAnimation])

    if (focused && animationSource) {
        return (
            <LottieView
                ref={animationRef}
                source={animationSource}
                style={{ width, height }}
                resizeMode="contain"
                autoPlay={false}
                loop={false}
                speed={1.4}
            />
        )
    }

    if (normalAnimationSource) {
        return (
            <LottieView
                ref={playNormalAnimation ? animationRef : undefined}
                source={normalAnimationSource}
                style={{ width, height }}
                resizeMode="contain"
                autoPlay={false}
                loop={false}
                speed={1.4}
                onAnimationFinish={onNormalAnimationFinish}
                {...(!playNormalAnimation
                    ? {
                          progress: isInitialNormalFrame ? initialNormalProgress : 0,
                      }
                    : {})}
            />
        )
    }

    return null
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
