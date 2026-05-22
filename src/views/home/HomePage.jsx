import { Text, View, TouchableOpacity, Dimensions, Platform } from 'react-native'
import Animated, {
    useSharedValue,
    useAnimatedReaction,
    useAnimatedScrollHandler,
    useAnimatedRef,
    scrollTo,
    runOnJS,
    useDerivedValue,
    Easing,
    withTiming,
    runOnUI,
} from 'react-native-reanimated'
import { useIsFocused } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { useEffect, useState, useRef, useMemo, useCallback } from 'react'
import { HStack, VStack } from '@/components/ui'
import { useSelector, useDispatch } from 'react-redux'
import Icon from '@/components/Icon'
import { getStockhomeRankingStat, stockMyAcctPos } from '@/api/us-trade'
// import TokenList from '@/views/home/components/TokenList'
import Stonks100List from '@/views/home/components/Stonks100List'
import { useNavigation } from '@react-navigation/core'
import SearchStonksList from './components/SearchStonksList'
import AlignAndroidText from '@/components/AlignAndroidText'
import ContractSearchComponent from './components/ContractSearchComponent'
// import AsyncStorage from '@react-native-async-storage/async-storage'
import DottedUnderlineText from './components/DottedUnderlineText'
import { setShowBalance, setIsLoggedIn } from '@/store/slices/userslices'
import ReceiveCommon from './components/ReceiveCommon'
import StockContractsList from '@/views/home/components/StockContractsList'
import HomeHead from './components/HomeHeadOld'
import HomeSwiper from './components/HomeSwiper'
import SendModule from './components/SendModule'
import FavoriteList from '@/views/home/components/FavoriteList'
import ContractGainersList from '@/views/market/components/ContractGainersList'
import ContractNewstList from '@/views/market/components/ContractNewstList'
import SelfSelectedList from './components/SelfSelectedList'
import { useRemountRefresh } from '@/hooks/useRemountRefresh'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { ThemedRefreshControl, ThemedRefreshOverlay } from '@/components/ThemedRefreshControl'

import {
    Actionsheet,
    ActionsheetContent,
    ActionsheetDragIndicator,
    ActionsheetDragIndicatorWrapper,
    ActionsheetBackdrop,
} from '@/components/ui/actionsheet'
import { Button, ButtonText } from '@/components/ui/button'
import { Input, InputField } from '@/components/ui'
import { jsTheme } from '@/theme/jstheme'
import TabView from '@/components/TabView'
import HomeMessage from '../../assets/icon/HomeMessage'
import HomeService from '../../assets/icon/HomeService'
import HomeMore from '../../assets/icon/HomeMore'
import HotSpotStock from './components/HotSpotStock'
import FilterIcon from '@/assets/icon/FilterIcon'
import { debounce } from 'lodash-es'
import CryptocurrencyList from '@/views/market/components/CryptocurrencyList'
import GlobalIpRestrictionGuard from '@/components/GlobalIpRestrictionGuard'

export default function HomePage() {
    const dispatch = useDispatch()
    const isFocused = useIsFocused()
    const { t, i18n } = useTranslation()
    const navigation = useNavigation()
    const { theme, showBalance, isLoggedIn } = useSelector((state) => state.user)
    const { refreshKey, refreshControlProps, triggerRefresh } = useRemountRefresh()
    const [contractSearch, setContractSearch] = useState(false)
    const [showActionsheet, setShowActionsheet] = useState(false)
    const [sendModule, setSendModule] = useState(false)
    const [receiveModule, setReceiveModule] = useState(false)
    const insets = useSafeAreaInsets()

    const [tabIndex, setTabIndex] = useState(0)
    const [Stext, setStext] = useState('')
    const [searchText, setSearchText] = useState('')
    const [scrollEnabled, setScrollEnabled] = useState(false)

    const outerRef = useAnimatedRef()
    const outerScrollY = useSharedValue(0)
    const headerHeight = useSharedValue(0)
    const outerScrollEnabled = useSharedValue(false)
    const { height } = Dimensions.get('window')

    console.log('[ scrollEnabled ] >', scrollEnabled)
    const scrollHandler = useAnimatedScrollHandler({
        onScroll: (e) => {
            const y = Math.round(e.contentOffset.y)
            const hh = Math.round(headerHeight.value)
            const dy = y - outerScrollY.value
            console.log(
                'ScrollView滚动距离:' + y,
                '头部高度:' + hh,
                outerScrollY.value,
                scrollEnabled,
            )
            if (y < hh) {
                // console.log('ScrollView接近子列表:', y, hh)
                outerScrollEnabled.value = false
                outerScrollY.value = y
            } else {
                // console.log('子列表到位:', outerScrollY.value)
                outerScrollEnabled.value = true
                outerScrollY.value = hh
                scrollTo(outerRef, 0, hh, false)
            }
        },
    })

    useAnimatedReaction(
        () => outerScrollEnabled.value,
        (enabled) => {
            console.log('[ enabled ] >', enabled)
            runOnJS(setScrollEnabled)(enabled)
        },
    )

    const routes = useMemo(() => {
        return [
            {
                title: t('swaptrade_market_item_favorites'),
                component: SelfSelectedList,
                customProps: {
                    navigation,
                    Stext,
                    outerScrollY,
                    headerHeight,
                    outerRef,
                    scrollEnabled,
                },
            },
            {
                title: t('dela_spot'),
                component: Stonks100List,
                customProps: {
                    categoryPosition: 'right',
                    navigation,
                    Stext,
                    outerScrollY,
                    headerHeight,
                    outerRef,
                    scrollEnabled,
                },
            },
            {
                title: t('trade_chart_function_filter_options_futures'),
                component: StockContractsList,
                customProps: {
                    navigation,
                    Stext,
                    outerScrollY,
                    headerHeight,
                    outerRef,
                    scrollEnabled,
                },
            },
            {
                title: t('stonks_top_gainers'),
                component: ContractGainersList,
                customProps: {
                    navigation,
                    Stext,
                    outerScrollY,
                    headerHeight,
                    outerRef,
                    scrollEnabled,
                },
            },
            {
                title: t('chart_tooltip_triggerprice_lastprice'),
                component: ContractNewstList,
                customProps: {
                    navigation,
                    Stext,
                    outerScrollY,
                    headerHeight,
                    outerRef,
                    scrollEnabled,
                },
            },
        ]
    }, [outerScrollY, Stext, scrollEnabled, i18n.language])
    // const routes = useMemo(() => {
    //     return [
    //         {
    //             title: t('stonks_cryptocurrency'),
    //             component: CryptocurrencyList,
    //             customProps: {
    //                 navigation,
    //                 Stext,
    //                 outerScrollY,
    //                 headerHeight,
    //                 outerRef,
    //                 scrollEnabled,
    //             },
    //         },
    //         {
    //             title: t('swaptrade_market_item_favorites'),
    //             component: SelfSelectedList,
    //             customProps: {
    //                 navigation,
    //                 Stext,
    //                 outerScrollY,
    //                 headerHeight,
    //                 outerRef,
    //                 scrollEnabled,
    //             },
    //         },
    //     ]
    // }, [outerScrollY, Stext, scrollEnabled, i18n.language])

    // const checkHandle = () => {
    //     if (status === null) {
    //         requestPermission()
    //     }
    // }
    // useEffect(() => {
    //     checkHandle()
    // }, [])
    const contractSearchHandleClose = () => setContractSearch(false)
    const searchHandleOpen = () => {
        if (tabIndex === 0) {
            setShowActionsheet(true)
        } else {
            setContractSearch(true)
        }
    }
    const handleClose = () => setShowActionsheet(false)
    const sendModuleOpen = () => setSendModule(true)
    const receiveModuleOpen = () => setReceiveModule(true)
    const sendModuleClose = () => setSendModule(false)
    const receiveModuleClose = () => setReceiveModule(false)
    const debouncedSearch = useMemo(
        (text) =>
            debounce(() => {
                console.log('实际搜索:', searchText)
                setStext(searchText)
            }, 1000),
        [searchText],
    )
    useEffect(() => {
        debouncedSearch()
        return () => {
            debouncedSearch.cancel()
        }
    }, [searchText])
    return (
        <View
            key={refreshKey}
            className="flex-1 bg-[--bg-color] pt-4 px-4"
            // style={{ paddingBottom: insets.bottom }}
        >
            <GlobalIpRestrictionGuard enabled={isFocused} />
            <View className="flex-row items-center justify-between h-12 gap-3 ">
                <TouchableOpacity onPress={() => navigation.push('PersonalCenter')}>
                    <HomeMore />
                </TouchableOpacity>
                <Input
                    className="border-0 my-4 flex-1 rounded-3xl bg-[--color-background-primary100]"
                    variant="outline"
                    size="md"
                    isDisabled={false}
                    isInvalid={false}
                    isReadOnly={false}
                    onFocus={() => {
                        if (headerHeight.value > 0) {
                            runOnUI(() => {
                                'worklet'
                                const start = outerScrollY.value
                                const end = headerHeight.value
                                const duration = 350
                                const startTime = Date.now()

                                const animate = () => {
                                    const now = Date.now()
                                    const progress = Math.min((now - startTime) / duration, 1)
                                    const eased = Easing.out(Easing.cubic)(progress)
                                    const y = start + (end - start) * eased
                                    scrollTo(outerRef, 0, y, false)

                                    if (progress < 1) {
                                        requestAnimationFrame(animate)
                                    }
                                }

                                animate()
                            })()
                        }
                    }}
                >
                    <Icon size={20} className="ml-4 text-[--color-text]" icon="&#xe620;" />
                    <InputField
                        className="text-[--color-text]"
                        placeholderTextColor={
                            theme == 'dark'
                                ? jsTheme.dark.colorTextSubtle
                                : jsTheme.light.colorTextSubtle
                        }
                        placeholder={t('stonks_search_name_or_code')}
                        value={searchText}
                        onChangeText={(text) => setSearchText(text)}
                    />
                </Input>
                {/* <TouchableOpacity onPress={() => navigation.push('HomeDrawer')}>
                    <HomeService />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => navigation.push('HomeDrawer')}>
                    <HomeMessage />
                </TouchableOpacity> */}
            </View>
            <Animated.ScrollView
                ref={outerRef}
                onScroll={scrollHandler}
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 100 }}
                scrollEnabled={true}
                refreshControl={<ThemedRefreshControl {...refreshControlProps} />}
            >
                {/* 顶部 Header，用于测量 headerHeight */}
                <Animated.View
                    onLayout={(e) => {
                        headerHeight.value = e.nativeEvent.layout.height
                    }}
                    style={{
                        paddingBottom: 10,
                    }}
                >
                    <HomeHead navigation={navigation} />
                    {/* <HotSpotStock /> */}
                    <HomeSwiper navigation={navigation} />
                </Animated.View>
                <Animated.View style={{ flex: 1, minHeight: height - 100 }}>
                    {/* <TouchableOpacity
                        style={{
                            position: 'absolute',
                            zIndex: 10,
                            right: 0,
                            top: 13,
                        }}
                    >
                        <FilterIcon />
                    </TouchableOpacity> */}
                    <TabView tabs={routes} onChange={(index, tabName) => setTabIndex(index)} />
                </Animated.View>
            </Animated.ScrollView>
            <ThemedRefreshOverlay refreshing={refreshControlProps?.refreshing} />
        </View>
    )
}
