import React, { useMemo, useEffect, useState, useRef, useCallback } from 'react'
import {
    Text,
    View,
    Platform,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    Dimensions,
} from 'react-native'
import { Image } from 'expo-image'
import { useIsFocused } from '@react-navigation/native'
import { useToast } from '@/hooks/useToast.jsx'
import Animated from 'react-native-reanimated'

import { formatNumber, truncateDecimals } from '@/utils/utils.js'
import { HStack, VStack, Spinner } from '@/components/ui'
import Icon from '@/components/Icon'
import { useNavigation } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import SkeletonLoading from 'expo-skeleton-loading'
import { getStockContractProducts, favoriteAdd, favoriteDelete } from '@/api/contract'
import { useSelector, useDispatch } from 'react-redux'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
import { buildContractDetailsRouteParams } from '@/features/trade/shared/utils/contractDetailsRoute'
const ITEM_HEIGHT = 80
import FavoriteIcon from '@/assets/icon/FavoriteIcon'
import useNestedScrolling from '@/hooks/useNestedScrolling'

const CryptocurrencyList = ({
    Stext = '',
    outerScrollY,
    headerHeight,
    outerRef,
    scrollEnabled,
}) => {
    const isFocused = useIsFocused()
    const toast = useToast()
    const { scrollHandler } = useNestedScrolling(outerScrollY, headerHeight, outerRef)

    const dispatch = useDispatch()
    const theme = useSelector((state) => state.user.theme)
    const [isAuthenticated, setisAuthenticated] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [contractStonkList, setContractStonkList] = useState([])
    const navigation = useNavigation()
    const { t, i18n } = useTranslation()
    const [loadMoreLoading, setLoadMoreLoading] = useState(false)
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
    const [tags, setTags] = useState('all')

    const paramsRef = useRef({
        pageIndex: 1,
        pageSize: 50,
        coType: 3,
        favorite: 2,
    })

    const [hasMore, setHasMore] = useState(true)
    const totalRef = useRef(50)
    const timerAccectRef = useRef(null) // 定时器引用
    console.log('[ 加密货币列表] >', totalRef.current)

    const getData = useCallback(
        (isMore) => {
            if (refreshing) return

            getStockContractProducts(paramsRef.current)
                .then((res) => {
                    console.log('[ 加密货币列表] >', res)
                    if (res.data?.list?.length && res.data?.list?.length > 0) {
                        setContractStonkList(res.data.list)
                    } else {
                        setContractStonkList([])
                    }

                    // if (res.data?.count && isMore !== 'interval') {
                    //     totalRef.current = res.data?.count
                    // }
                })
                .catch((err) => {
                    console.error('加密货币列表]-error', err)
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
    }, [isFocused, hasMore, Stext, tags])
    return (
        <View className="flex-1">
            <HStack className="items-center w-full gap-4 my-4">
                {items.map((item, index) => {
                    return (
                        <TouchableOpacity
                            key={index}
                            onPress={() => {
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
                <FlatList
                    data={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]}
                    renderItem={({ item, index }) => (
                        <SkeletonLoading
                            background={theme == 'dark' ? '#555555' : '#AFAFAF'}
                            highlight={theme == 'dark' ? '#555555' : '#AFAFAF'}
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
                    data={contractStonkList}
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
                                    navigation.navigate(
                                        'ContractDetails',
                                        buildContractDetailsRouteParams(item),
                                    )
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
                    onScroll={scrollHandler}
                    scrollEventThrottle={16}
                    overScrollMode={Platform.OS == 'android' ? 'never' : 'auto'}
                    bounces={Platform.OS == 'android' ? false : true}
                    nestedScrollEnabled={true}
                    scrollEnabled={Platform.OS == 'android' ? scrollEnabled : true}
                />
            )}
        </View>
    )
}

export default CryptocurrencyList
