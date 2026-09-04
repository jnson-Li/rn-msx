import React, { useMemo, useEffect, useState, useRef, useCallback } from 'react'
import {
    Text,
    View,
    RefreshControl,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    Platform,
} from 'react-native'
import Animated, {
    useAnimatedScrollHandler,
    scrollTo,
    useSharedValue,
} from 'react-native-reanimated'
import { Image } from 'expo-image'
import { useIsFocused } from '@react-navigation/native'
import { useToast } from '@/hooks/useToast.jsx'

import { formatNumber, truncateDecimals } from '@/utils/utils.js'
import { HStack, VStack, Spinner } from '@/components/ui'
import Icon from '@/components/Icon'
import { useNavigation } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import SkeletonLoading from 'expo-skeleton-loading'
import { getMarketList } from '@/api/market-home'
import { favoriteAdd, favoriteDelete } from '@/api/contract'
import { useSelector, useDispatch } from 'react-redux'
import { bumpFavoritesVersion } from '@/store/slices/favorite-slice'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
const ITEM_HEIGHT = 80
import FavoriteIcon from '@/assets/icon/FavoriteIcon'
const envImg = process.env.EXPO_PUBLIC_APP_VARIANT
const ContractCollectionList = ({
    navigation,
    close,
    Stext = '',
    outerScrollY,
    headerHeight,
    outerRef,
    scrollEnabled,
}) => {
    const isFocused = useIsFocused()
    const toast = useToast()

    const dispatch = useDispatch()
    const theme = useSelector((state) => state.user.theme)
    const [isAuthenticated, setisAuthenticated] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [contractStonkList, setContractStonkList] = useState([])
    const [tags, setTags] = useState(1)
    // const navigation = useNavigation()
    const { t, i18n } = useTranslation()
    // const [loadMoreLoading, setLoadMoreLoading] = useState(false)
    const items = useMemo(
        () => [
            // {
            //     key: 1,
            //     label: t('stonks_stonks100'),
            // },
            // {
            //     key: 2,
            //     label: t('stonks_hk_stonks'),
            // },
            {
                key: 3,
                label: t('stonks_cryptocurrency'),
            },
        ],
        [t],
    )
    const paramsRef = useRef({
        scene: 'market',
        tab: 'favorites',
        category: 'crypto',
    })

    const [hasMore, setHasMore] = useState(true)
    const timerAccectRef = useRef(null) // 定时器引用

    const filteredContractStonkList = useMemo(() => {
        const text = String(Stext || '')
            .trim()
            .toUpperCase()
        if (!text) return contractStonkList
        return contractStonkList.filter((item) => {
            const symbol = String(item?.symbol || '').toUpperCase()
            const name = String(item?.name || '').toUpperCase()
            const nameZh = String(item?.nameZh || '').toUpperCase()
            return symbol.includes(text) || name.includes(text) || nameZh.includes(text)
        })
    }, [contractStonkList, Stext])

    const prevInnerY = useSharedValue(0)
    const scrollHandler = useAnimatedScrollHandler({
        onScroll: (e) => {
            const y = Math.round(e.contentOffset.y)
            const dy = y - prevInnerY.value
            const hh = Math.round(headerHeight.value)
            prevInnerY.value = y
            // 向上滚动（dy > 0）驱动外层上推
            if (y > 0 && dy > 0 && outerScrollY.value < hh) {
                const nextOuter = Math.min(hh, outerScrollY.value + dy)
                scrollTo(outerRef, 0, nextOuter, false)
                outerScrollY.value = nextOuter
                prevInnerY.value = 0
                return
            }
            // 向下 overscroll，驱动外层下拉
            if (y < 0 && outerScrollY.value > 0) {
                const nextOuter = Math.max(0, outerScrollY.value + y)
                scrollTo(outerRef, 0, nextOuter, false)
                outerScrollY.value = nextOuter
                prevInnerY.value = 0
                return
            }
        },
    })

    useEffect(() => {
        getData('type')
        if (isFocused && !timerAccectRef.current) {
            timerAccectRef.current = setInterval(() => {
                getData('interval')
            }, 5000)
        } else {
            clearInterval(timerAccectRef.current)
            timerAccectRef.current = null
        }
        return () => {
            if (timerAccectRef.current) {
                clearInterval(timerAccectRef.current)
                timerAccectRef.current = null
            }
        }
    }, [isFocused])

    // const loadMoreThrottled = () => {
    //     setLoadMoreLoading(true)
    //     getData('more')
    // }

    // const loadMoreThrottled = useMemo(
    //     () =>
    //         throttle(
    //             () => {
    //                 setLoadMoreLoading(true)
    //                 getData('more')
    //             },
    //             3000,
    //             { leading: true },
    //         ), // 禁用首次立即执行
    //     [loadMoreLoading, pageRef.current],
    // )
    const mapMarketFavoriteItem = (item) => ({
        ...item,
        symbol: item?.symbol ?? '',
        price: item?.price ?? item?.lastPrice ?? 0,
        upDownsScope: item?.todaysChangePerc ?? item?.changePct ?? 0,
        is_favorite: item?.is_favorite ?? item?.isFavorite ?? 1,
        type: item?.product ?? item?.type ?? 5,
    })

    const getData = useCallback(
        (isMore) => {
            if (refreshing) return

            getMarketList(paramsRef.current)
                .then((res) => {
                    const list = res.data?.list ?? []
                    const mapped = list.map(mapMarketFavoriteItem)
                    setContractStonkList(mapped)
                })
                .catch((err) => {
                    console.error('合约收藏-error', err)
                })
                .finally(() => {
                    setRefreshing(false)
                    setHasMore(false)
                })
        },
        [refreshing, setContractStonkList, hasMore, tags],
    )

    const refreshData = () => {
        setRefreshing(true)
        getData('refresh')
    }

    const collectHandle = (item) => {
        if (!isAuthenticated) {
            toast.show({
                message: t('swaptrade_selecttoken_toast_connect_wallet'),
                type: 'success',
                // duration: 2000,
                // position: 'top',
                // offset: -20,
            })
            return
        }
        const favoriteType = item.type == 2 ? 2 : 5
        const nextIsFavorite = item.is_favorite == 0 ? 1 : 0
        const updateItemFavorite = () => {
            setContractStonkList((prev) =>
                prev.map((it) =>
                    it.symbol === item.symbol && it.type === item.type
                        ? { ...it, is_favorite: nextIsFavorite }
                        : it,
                ),
            )
            dispatch(bumpFavoritesVersion())
        }

        if (item.is_favorite == 0) {
            favoriteAdd({
                symbol: item.symbol,
                type: favoriteType,
            })
                .then((res) => {
                    updateItemFavorite()
                    toast.show({
                        message: t('stonks_add_to_favorites'),
                        type: 'success',
                    })
                })
                .catch((error) => {
                    toast.show({
                        message: error?.message || t('commonall_error_toast'),
                        type: 'error',
                    })
                })
        } else {
            favoriteDelete({
                symbol: item.symbol,
                type: favoriteType,
            })
                .then((res) => {
                    updateItemFavorite()
                    toast.show({
                        message: t('trade_tutorials_tooltips_remove_from_favorites'),
                        type: 'success',
                    })
                })
                .catch((error) => {
                    toast.show({
                        message: error?.message || t('commonall_error_toast'),
                        type: 'error',
                    })
                })
        }
    }
    return (
        <View className="flex-1">
            {/* <HStack className="items-center w-full gap-4 my-4">
                {items.map((item, index) => {
                    return (
                        <TouchableOpacity
                            key={index}
                            onPress={() => {
                                setTags(item.key)
                                paramsRef.current.coType = item.key
                            }}
                        >
                            <Text
                                className={`${tags == item.key ? 'text-[--color-text]' : 'text-[--color-text-subtle]'} text-[16px] font-medium `}
                            >
                                {item.label}
                            </Text>
                        </TouchableOpacity>
                    )
                })}
            </HStack> */}
            <HStack className="items-center justify-between w-full my-4">
                <Text className="text-[--color-text-weak] text-[14px]">
                    # {t('swaptrade_market_item_name')}
                </Text>
                <Text className="text-[--color-text-weak] text-[14px]">
                    {t('swaptrade_home_txs_price')} / {t('ok_component_okline_common_change')}
                </Text>
            </HStack>
            {hasMore ? (
                <FlatList
                    data={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]}
                    renderItem={({ item, index }) => (
                        <SkeletonLoading
                            background={theme === 'light' ? '#d9d9d9' : '#555555'}
                            highlight={theme === 'light' ? '#ffffff' : '#666666'}
                        >
                            <View className="flex flex-row items-center justify-between py-4">
                                <View className="flex-row items-center justify-between flex-1">
                                    <View className="flex flex-row items-center justify-between">
                                        <View className="flex-col gap-2">
                                            <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                                            <View className="w-48 h-3 bg-[--color-background-primary100] rounded"></View>
                                        </View>
                                    </View>
                                    <View className="flex-col items-end gap-2">
                                        <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                                        <View className="w-28 h-3 bg-[--color-background-primary100] rounded"></View>
                                    </View>
                                </View>
                            </View>
                        </SkeletonLoading>
                    )}
                    keyExtractor={(item, index) => index.toString()}
                    showsVerticalScrollIndicator={false}
                    refreshing={refreshing}
                    onRefresh={() => {
                        refreshData()
                    }}
                />
            ) : (
                <Animated.FlatList
                    data={filteredContractStonkList}
                    renderItem={({ item, index }) => (
                        <HStack
                            className="flex items-center flex-1 gap-3"
                            style={{ height: ITEM_HEIGHT }}
                        >
                            <TouchableOpacity
                                onPress={() => collectHandle(item)}
                                className="flex-row items-center justify-center p-1"
                            >
                                <FavoriteIcon
                                    borderColor={item.is_favorite ? '#FEAE2B' : '#afafaf'}
                                    fillColor={item.is_favorite ? '#FEAE2B' : '#fff'}
                                />
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={() => {
                                    close && close()
                                    navigation.navigate('CryptoSpotChartDetails', { ...item })
                                }}
                                className="flex-row items-center justify-between flex-1"
                            >
                                <View className="flex-row items-center w-1/2 gap-3 ">
                                    <View className="flex-col gap-2 ">
                                        <Text className="text-[14px] font-medium  text-[--color-text]">
                                            {item.symbol +
                                                `${item.type == 1 || item.coType == 1 ? '.M-USD' : ''}`}
                                        </Text>
                                        <View className="flex flex-row items-center">
                                            <Text className="text-[--color-text-subtle] text-[12px]">
                                                {i18n.language == 'zh' ? item.nameZh : item.name}
                                            </Text>
                                        </View>
                                    </View>
                                </View>
                                <VStack className="items-end justify-center gap-2 ">
                                    <Text className="text-[14px] font-medium  text-[--color-text]">
                                        {'$' + truncateDecimals(item.price, 2)}
                                    </Text>
                                    <Text
                                        className={`font-medium text-right  ${
                                            item.upDownsScope > 0
                                                ? 'text-[--color-text-up]'
                                                : item.upDownsScope < 0
                                                  ? 'text-[--color-text-down]'
                                                  : 'text-[--color-text-subtle]'
                                        }`}
                                    >
                                        {item.upDownsScope > 0
                                            ? '+' + formatNumber(item.upDownsScope, 2) + '%'
                                            : item.upDownsScope == 0
                                              ? '0%'
                                              : formatNumber(item.upDownsScope, 2) + '%'}
                                    </Text>
                                </VStack>
                            </TouchableOpacity>
                        </HStack>
                    )}
                    ListFooterComponent={
                        <View className="items-center w-full pt-3 pb-10 h-28"></View>
                    }
                    ListEmptyComponent={
                        <View className="flex-col items-center justify-center flex-1">
                            <Image
                                source={theme == 'light' ? frameLightPic : frameDarkPic}
                                style={{
                                    width: 150,
                                    height: 150,
                                }}
                                contentFit="contain"
                            />
                            <Text className="text-[16px] font-medium text-center text-[--color-text]">
                                {t('colisting_list_text_nodata')}
                            </Text>
                        </View>
                    }
                    keyExtractor={(item, index) => item.symbol}
                    showsVerticalScrollIndicator={false}
                    initialNumToRender={10}
                    maxToRenderPerBatch={5}
                    windowSize={5}
                    getItemLayout={(data, index) => ({
                        length: ITEM_HEIGHT,
                        offset: ITEM_HEIGHT * index,
                        index,
                    })}
                    onScroll={scrollHandler}
                    scrollEventThrottle={16}
                    overScrollMode={Platform.OS == 'android' ? 'never' : 'auto'}
                    bounces={Platform.OS == 'android' ? false : true}
                    nestedScrollEnabled={true}
                    scrollEnabled={Platform.OS == 'android' ? scrollEnabled : true}
                    // refreshControl={
                    //     <RefreshControl
                    //         tintColor="#d9d9d9"
                    //         refreshing={refreshing}
                    //         onRefresh={() => {
                    //             refreshData()
                    //         }}
                    //     />
                    // }
                />
            )}
        </View>
    )
}

export default ContractCollectionList
