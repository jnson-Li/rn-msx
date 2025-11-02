import React, { useMemo, useEffect, useState, useRef, useCallback } from 'react'
import {
    Text,
    View,
    RefreshControl,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    Dimensions,
} from 'react-native'
import { Image } from 'expo-image'
import { useIsFocused } from '@react-navigation/native'
import Animated, { useAnimatedScrollHandler, scrollTo } from 'react-native-reanimated'

import { formatNumber, truncateDecimals } from '@/utils/utils.js'
import { HStack, VStack, Spinner } from '@/components/ui'
import Icon from '@/components/Icon'
import { useNavigation } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import SkeletonLoading from 'expo-skeleton-loading'
import { getStockContractProducts, favoriteAdd, favoriteDelete } from '@/api/contract'
import SortIcon from '@/assets/icon/SortIcon'
import { useToast } from '@/hooks/useToast.jsx'
import { useSelector, useDispatch } from 'react-redux'

import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
const ITEM_HEIGHT = 80
import FavoriteIcon from '@/assets/icon/FavoriteIcon'
const envImg = process.env.EXPO_PUBLIC_APP_VARIANT
const StockContractsList = ({ navigation, close, Stext, outerScrollY, headerHeight, outerRef }) => {
    const isFocused = useIsFocused()
    const toast = useToast()

    const dispatch = useDispatch()
    const theme = useSelector((state) => state.user.theme)
    const [isAuthenticated, setisAuthenticated] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [contractStonkList, setContractStonkList] = useState([])
    // const navigation = useNavigation()
    const { t, i18n } = useTranslation()
    const items = useMemo(
        () => [
            {
                key: 'all',
                label: t('commonall_column_tab_all'),
            },
            {
                key: 'newest',
                label: t('chart_tooltip_triggerprice_lastprice'),
            },
            {
                key: 'desc',
                label: t('stonks_top_gainers'),
            },
            {
                key: 'asc',
                label: t('stonks_top_losers'),
            },
        ],
        [t],
    )

    const tagsRef = useRef('all')
    const [tags, setTags] = useState('all')
    const paramsRef = useRef({
        pageIndex: 1,
        pageSize: 200,
        coType: 1,
        favorite: 2,
    })

    const [hasMore, setHasMore] = useState(true)
    // const pageRef = useRef(50)
    // const totalRef = useRef(50)
    const timerAccectRef = useRef(null) // 定时器引用

    const scrollHandler = useAnimatedScrollHandler({
        onScroll: (e) => {
            const y = e.contentOffset.y

            if (outerScrollY.value < headerHeight.value && y > 0) {
                const newY = Math.min(headerHeight.value, outerScrollY.value + y)
                scrollTo(outerRef, 0, newY, false)
                outerScrollY.value = newY
            }

            if (y < -80 && outerScrollY.value > 0) {
                const newY = Math.max(0, outerScrollY.value + y)
                scrollTo(outerRef, 0, newY, false)
                outerScrollY.value = newY
            }
        },
    })

    useEffect(() => {
        paramsRef.current.search = Stext
        getData('type')
        if (!hasMore && contractStonkList.length == 0) {
            if (timerAccectRef.current) {
                clearInterval(timerAccectRef.current)
                timerAccectRef.current = null
            }
            return
        }
        if (isFocused && !timerAccectRef.current) {
            timerAccectRef.current = setInterval(() => {
                getData('interval')
            }, 5000)
        } else if (isFocused && timerAccectRef.current) {
            clearInterval(timerAccectRef.current)
            timerAccectRef.current = setInterval(() => {
                if (isMountedRef.current) {
                    getData('interval')
                }
            }, 5000)
        } else if (!isFocused && timerAccectRef.current) {
            clearInterval(timerAccectRef.current)
            timerAccectRef.current = null
        }
        return () => {
            if (timerAccectRef.current) {
                clearInterval(timerAccectRef.current)
                timerAccectRef.current = null
            }
        }
    }, [isFocused, tags, hasMore, Stext, contractStonkList.length])

    console.log('[ RWA合约定时器 ] >', timerAccectRef.current)
    const getData = useCallback(
        (isMore) => {
            if (refreshing) return

            getStockContractProducts(paramsRef.current)
                .then((res) => {
                    console.log('[ RWA合约列表] >', contractStonkList.length, res.data?.count)
                    if (res.data?.list?.length && res.data?.list?.length > 0) {
                        setContractStonkList(res.data.list)
                        // pageRef.current = res.data.list.length
                    } else {
                        setContractStonkList([])
                        // pageRef.current = 0
                    }

                    // if (res.data?.count && isMore !== 'interval') {
                    //     totalRef.current = res.data?.count
                    // }
                })
                .catch((err) => {
                    console.error('RWA美股列表-error', err)
                })
                .finally(() => {
                    setRefreshing(false)
                    setHasMore(false)
                })
        },
        [tagsRef.current, tagsRef.current, setContractStonkList, refreshing, hasMore],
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
                duration: 2000,
                position: 'top',
                offset: -20,
            })
            return
        }
        if (item.is_favorite == 0) {
            favoriteAdd({
                symbol: item.symbol,
                type: item.type == 3 ? 3 : 2,
            }).then((res) => {
                toast.show({
                    message: t('stonks_add_to_favorites'),
                    type: 'success',
                    duration: 2000,
                    position: 'top',
                    offset: -20,
                })
            })
        } else {
            favoriteDelete({
                symbol: item.symbol,
                type: item.type == 3 ? 3 : 2,
            }).then((res) => {
                toast.show({
                    message: t('trade_tutorials_tooltips_remove_from_favorites'),
                    type: 'success',
                    duration: 2000,
                    position: 'top',
                    offset: -20,
                })
            })
        }
    }
    return (
        <View className="flex-1 bg-[--bg-color]">
            <HStack className="items-center w-full gap-4 my-4">
                {items.map((item, index) => {
                    return (
                        <TouchableOpacity
                            key={index}
                            onPress={() => {
                                // tagsRef.current = item.key
                                setTags(item.key)
                                switch (item.key) {
                                    case 'newest':
                                        paramsRef.current.sorted_by = 'newest'
                                        paramsRef.current.rank = 'desc'
                                        break
                                    case 'desc':
                                        paramsRef.current.sorted_by = 'upDownsScope'
                                        paramsRef.current.rank = 'desc'
                                        break
                                    case 'asc':
                                        paramsRef.current.sorted_by = 'upDownsScope'
                                        paramsRef.current.rank = 'asc'
                                        break
                                }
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
            </HStack>
            <HStack className="items-center justify-between w-full my-4">
                <Text className="text-[--color-text-weak] text-[14px]">
                    # {t('swaptrade_market_item_name')}
                </Text>
                <Text className="text-[--color-text-weak] text-[14px]">
                    {t('swaptrade_home_txs_price')} / {t('ok_component_okline_common_change')}
                </Text>
            </HStack>
            {hasMore ? (
                <Animated.FlatList
                    data={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]}
                    renderItem={({ item, index }) => (
                        <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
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
                    data={contractStonkList}
                    renderItem={({ item, index }) => (
                        <HStack
                            className="flex items-center flex-1 gap-2"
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
                                    navigation.navigate('ContractPage', item)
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
                        <View className="items-center w-full pt-3 pb-10 h-28">
                            {/* {loadMoreLoading ? (
                                <Spinner size="small" color="#afafaf" />
                            ) : contractStonkList.length < totalRef.current ? (
                                <TouchableOpacity
                                    onPress={() => {
                                        tagsRef.current = 'more'
                                        loadMoreThrottled()
                                    }}
                                >
                                    <Text className="text-[--color-text-subtle]">
                                        {t('commonall_text_btn_view_more')}
                                    </Text>
                                </TouchableOpacity>
                            ) : (
                                <Text className="text-[--color-text-subtle]">
                                    {t('no_more_data')}
                                </Text>
                            )} */}
                        </View>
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
                    // onEndReached={() => {
                    //     loadMoreThrottled()
                    // }}
                    // onEndReachedThreshold={0.1}
                    getItemLayout={(data, index) => ({
                        length: ITEM_HEIGHT,
                        offset: ITEM_HEIGHT * index,
                        index,
                    })}
                    nestedScrollEnabled={true}
                    scrollEventThrottle={16}
                    onScroll={scrollHandler}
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

export default StockContractsList
