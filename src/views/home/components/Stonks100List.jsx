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
    useAnimatedRef,
    useAnimatedScrollHandler,
    scrollTo,
    useSharedValue,
    runOnJS,
    useAnimatedReaction,
} from 'react-native-reanimated'
import { Image } from 'expo-image'
import { useIsFocused } from '@react-navigation/native'
import { formatNumber, addressAbbreviationOther } from '@/utils/utils.js'
import { HStack, VStack, Text as GUIText } from '@/components/ui'
import Icon from '@/components/Icon'
import { useNavigation } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import SkeletonLoading from 'expo-skeleton-loading'
import { queryUsStocksList } from '@/api/us-trade'
import SortIcon from '@/assets/icon/SortIcon'
import { useSelector, useDispatch } from 'react-redux'
import { setStonk100ListStore } from '@/store/slices/homeslices'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
import AlignAndroidText from '@/components/AlignAndroidText'
import Blurred3DBadge from '@/components/Blurred3DImage'

const ITEM_HEIGHT = 80
const envImg = process.env.EXPO_PUBLIC_APP_VARIANT
const Stonks100List = ({ Stext = '', outerScrollY, headerHeight, outerRef, scrollEnabled }) => {
    const isFocused = useIsFocused()

    const dispatch = useDispatch()
    const theme = useSelector((state) => state.user.theme)
    const { stonkList } = useSelector((state) => state.home)
    const [orderList, setOrderList] = useState([0, 0, 0, 0])
    const [refreshing, setRefreshing] = useState(false)
    const navigation = useNavigation()
    const { t, i18n } = useTranslation()
    console.log('[ Stonks100ListscrollEnabled ] >', scrollEnabled)
    const [orderType, setOrderType] = useState('')
    const countRef = useRef(0)
    const timerAccectRef = useRef(null)
    const [hasMore, setHasMore] = useState(true)
    const listRef = useAnimatedRef()
    const prevInnerY = useSharedValue(0)
    const scrollHandler = useAnimatedScrollHandler({
        onScroll: (e) => {
            if (!stonkList || stonkList.length == 0) return
            const y = Math.round(e.contentOffset.y)
            const dy = y - prevInnerY.value
            const hh = Math.round(headerHeight.value)
            prevInnerY.value = y
            console.log('[ 现货y子组件 ] >', y, dy, outerScrollY.value, hh)
            // 向上滚动（dy > 0）驱动外层上推
            if (y > 0 && dy > 0 && outerScrollY.value < hh) {
                const nextOuter = Math.min(hh, outerScrollY.value + dy)
                console.log('[ 现货子组件上滑 ] >', nextOuter)
                scrollTo(outerRef, 0, nextOuter, false)
                outerScrollY.value = nextOuter
                scrollTo(listRef, 0, 0, false)
                prevInnerY.value = 0
                return
            }
            // 向下 overscroll，驱动外层下拉
            if (y < 0 && outerScrollY.value > 0) {
                const nextOuter = Math.max(0, outerScrollY.value + y)
                console.log('[ 现货子组件下拉 ] >', nextOuter)
                scrollTo(outerRef, 0, nextOuter, false)
                outerScrollY.value = nextOuter
                scrollTo(listRef, 0, 0, false)
                prevInnerY.value = 0
                return
            }
        },
    })

    const orderHandler = (key) => {
        if (key != orderType) {
            countRef.current = 1
        } else {
            countRef.current++
        }
        setOrderType(key)
        if (countRef.current > 2) {
            countRef.current = 0
        }
        switch (key) {
            case 'volume':
                setOrderList([countRef.current, 0, 0, 0])
                break
            case 'market_cap':
                setOrderList([0, countRef.current, 0, 0])
                break

            case 'price':
                setOrderList([0, 0, countRef.current, 0])
                break
            case 'todaysChange':
                setOrderList([0, 0, 0, countRef.current])
                break

            default:
                setOrderList([0, 0, 0, 0])
                break
        }
    }

    useEffect(() => {
        getData('type')
        if (!hasMore && stonkList.length == 0) {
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
    }, [isFocused, hasMore, Stext, orderType])

    const getData = useCallback(
        (isMore) => {
            if (refreshing) return
            queryUsStocksList({
                page: 1,
                pageSize: 200,
                rank: countRef.current == 0 ? '' : countRef.current == 1 ? 'ase' : 'desc',
                search: Stext,
                key: orderType,
            })
                .then((res) => {
                    if (res.data.data.length && res.data.data.length > 0) {
                        dispatch(setStonk100ListStore(res.data.data))
                        // pageRef.current = res.data.data.length
                    } else {
                        dispatch(setStonk100ListStore([]))
                        // pageRef.current = 0
                    }
                })
                .catch((err) => {
                    console.error('现货列表', err)
                })
                .finally(() => {
                    setRefreshing(false)
                    setHasMore(false)
                })
        },
        [Stext, refreshing, orderType, hasMore],
    )

    const refreshData = () => {
        setRefreshing(true)
        getData('refresh')
    }
    return (
        <View className="flex-1 ">
            <HStack className="items-center justify-between w-full my-4">
                <HStack className="items-center gap-2 ">
                    <TouchableOpacity
                        onPress={() => {
                            orderHandler('volume')
                        }}
                    >
                        <HStack className="items-center">
                            <AlignAndroidText
                                className="text-[--color-text-weak]"
                                style={{
                                    fontSize: 12,
                                    marginTop: Platform.OS == 'android' ? -1 : 0,
                                }}
                            >
                                {t('commonall_filter_title_volume')}
                            </AlignAndroidText>
                            <SortIcon themeType={orderList[0]} />
                        </HStack>
                    </TouchableOpacity>
                    <Text className="text-[--color-text-subtle-weak]">|</Text>

                    <TouchableOpacity
                        onPress={() => {
                            orderHandler('market_cap')
                        }}
                    >
                        <HStack className="items-center ">
                            <AlignAndroidText
                                className="text-[--color-text-weak]"
                                style={{
                                    fontSize: 12,
                                    marginTop: Platform.OS == 'android' ? -1 : 0,
                                }}
                            >
                                {t('commonall_filter_title_market_cap')}
                            </AlignAndroidText>
                            <SortIcon themeType={orderList[1]} />
                        </HStack>
                    </TouchableOpacity>
                </HStack>
                <HStack className="items-center gap-2 ">
                    <TouchableOpacity
                        onPress={() => {
                            orderHandler('price')
                        }}
                    >
                        <HStack className="items-center">
                            <AlignAndroidText
                                className="text-[--color-text-weak]"
                                style={{
                                    fontSize: 12,
                                    marginTop: Platform.OS == 'android' ? -1 : 0,
                                }}
                            >
                                {t('commonall_filter_title_price')}
                            </AlignAndroidText>
                            <SortIcon themeType={orderList[2]} />
                        </HStack>
                    </TouchableOpacity>
                    <Text className="text-[--color-text-subtle-weak]">|</Text>
                    <TouchableOpacity
                        onPress={() => {
                            orderHandler('todaysChange')
                        }}
                    >
                        <HStack className="items-center">
                            <AlignAndroidText
                                className="text-[--color-text-weak]"
                                style={{
                                    fontSize: 12,
                                    marginTop: Platform.OS == 'android' ? -1 : 0,
                                }}
                            >
                                {t('ok_component_okline_common_change')}
                            </AlignAndroidText>
                            <SortIcon themeType={orderList[3]} />
                        </HStack>
                    </TouchableOpacity>
                </HStack>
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
                    ref={listRef}
                    data={stonkList}
                    renderItem={({ item, index }) => (
                        <TouchableOpacity
                            className="flex flex-row items-center justify-between"
                            style={{ height: ITEM_HEIGHT }}
                            onPress={() => {
                                navigation.navigate('Stonks100Details', item)
                            }}
                        >
                            <View className="flex-row items-center w-1/2 gap-3 ">
                                <Blurred3DBadge src={item.icon} symbol={item.symbol} />
                                <View className="flex-col gap-2 ">
                                    <Text className="text-[14px] font-medium  text-[--color-text]">
                                        {(i18n.language == 'zh' ? item.name_zh : item.name) +
                                            ' - MSX'}
                                    </Text>
                                    <View className="flex flex-row items-center">
                                        <Text className="text-[--color-text-subtle] text-[12px]">
                                            {item.symbol + '.M'}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                            <VStack className="items-end justify-center gap-2 ">
                                <Text className="text-[14px] font-medium  text-[--color-text]">
                                    {'$' + item.price}
                                </Text>
                                <Text
                                    className={`font-medium  ${
                                        item.todaysChange < 0
                                            ? 'text-[--color-text-down] text-[12px]'
                                            : 'text-[--color-text-up] text-[12px]'
                                    }`}
                                >
                                    {`${
                                        item.todaysChange < 0
                                            ? '-$' + formatNumber(Math.abs(item.todaysChange))
                                            : '+$' + formatNumber(item.todaysChange)
                                    } (${formatNumber(item.todaysChangePerc, 2) + '%'})`}
                                </Text>
                            </VStack>
                        </TouchableOpacity>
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
                    // refreshControl={
                    //     <RefreshControl
                    //         tintColor="#d9d9d9"
                    //         refreshing={refreshing}
                    //         onRefresh={() => {
                    //             refreshData()
                    //         }}
                    //     />
                    // }
                    // onEndReached={() => {
                    //     loadMoreThrottled()
                    // }}
                    // onEndReachedThreshold={0.1}
                    getItemLayout={(data, index) => ({
                        length: ITEM_HEIGHT,
                        offset: ITEM_HEIGHT * index,
                        index,
                    })}
                />
            )}
        </View>
    )
}

export default Stonks100List
