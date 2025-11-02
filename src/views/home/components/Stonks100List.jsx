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
import Animated, { useAnimatedScrollHandler, scrollTo } from 'react-native-reanimated'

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
import useSortType from '@/hooks/useSortType'
import { useSelector, useDispatch } from 'react-redux'
import { setStonk100ListStore } from '@/store/slices/homeslices'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
import AlignAndroidText from '@/components/AlignAndroidText'
import Blurred3DBadge from '@/components/Blurred3DImage'

const ITEM_HEIGHT = 80
import DropdownSelector from '@/components/DropdownSelector'
const envImg = process.env.EXPO_PUBLIC_APP_VARIANT
const Stonks100List = ({ Stext = '', outerScrollY, headerHeight, outerRef }) => {
    const isFocused = useIsFocused()

    const dispatch = useDispatch()
    const theme = useSelector((state) => state.user.theme)
    const { stonkList } = useSelector((state) => state.home)
    const { changeStyleStatusBar, styleStatusBar } = useSortType()
    // const [stonkList, setStonkList] = useState([])
    const [refreshing, setRefreshing] = useState(false)
    const navigation = useNavigation()
    const { t, i18n } = useTranslation()
    const items = useMemo(
        () => [
            {
                key: 'ALL',
                label: t('commonall_column_tab_all'),
            },
            {
                key: 'ETF',
                label: t('stonks_us_tag_etf'),
            },
            {
                key: 'CCS',
                label: t('stonks_us_tag_ccs'),
            },
            {
                key: 'Pharmaceuticals',
                label: t('stonks_us_tag_pharmaceuticals'),
            },
            {
                key: 'Semiconductors',
                label: t('stonks_us_tag_semiconductors'),
            },
            {
                key: 'Crypto',
                label: t('stonks_us_tag_crypto'),
            },
            {
                key: 'Consumer',
                label: t('stonks_us_tag_consumer'),
            },
            {
                key: 'Gaming',
                label: t('stonks_us_tag_gaming'),
            },
            {
                key: 'Technology',
                label: t('stonks_us_tag_technology'),
            },
            {
                key: 'Energy',
                label: t('stonks_us_tag_energy'),
            },
            {
                key: 'Aviation',
                label: t('stonks_us_tag_aviation'),
            },
            {
                key: 'Finance',
                label: t('stonks_us_tag_finance'),
            },
        ],
        [t],
    )
    const [tagsLabel, setTagsLabel] = useState(items[0])
    const tagsRef = useRef('ALL')
    const styleStatusBarRef = useRef(styleStatusBar)
    const isMountedRef = useRef(true)
    const timerAccectRef = useRef(null)

    const [hasMore, setHasMore] = useState(true)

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
        styleStatusBarRef.current = styleStatusBar
    }, [styleStatusBar])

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
    }, [isFocused, tagsRef.current, hasMore, Stext, styleStatusBarRef.current])

    const getData = useCallback(
        (isMore) => {
            if (refreshing) return
            queryUsStocksList({
                page: 1,
                pageSize: 200,
                rank: styleStatusBarRef.current == 'default' ? '' : styleStatusBarRef.current,
                tags: tagsRef.current == 'ALL' ? '' : tagsRef.current,
                search: Stext,
                key: styleStatusBarRef.current == 'default' ? '' : 'todaysChangePerc',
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
                    console.error('RWA列表', err)
                })
                .finally(() => {
                    setRefreshing(false)
                    setHasMore(false)
                })
        },
        [Stext, refreshing, hasMore],
    )

    const refreshData = () => {
        setRefreshing(true)
        getData('refresh')
    }
    return (
        <View className="flex-1 ">
            <HStack className="items-center justify-between w-full my-4">
                <DropdownSelector
                    renderTrigger={() => (
                        <View className="flex-row items-center justify-center px-2 gap-1 h-8 min-w-20 rounded-3xl bg-[--color-background-primary100]">
                            <AlignAndroidText
                                className="text-[--color-text-weak]"
                                style={{
                                    fontSize: 12,
                                }}
                            >
                                {tagsLabel.label}
                            </AlignAndroidText>
                            <Icon className=" text-[--color-text-weak]" size={14} icon="&#xe640;" />
                        </View>
                    )}
                    renderItem={(item) => (
                        <HStack className="items-center justify-center w-full h-12">
                            <Text className="text-[12px] text-[--color-text]">{item.label}</Text>
                        </HStack>
                    )}
                    options={items}
                    defaultSelectedKey={tagsLabel.key}
                    dropdownStyle={{
                        top: 40,
                        left: 10,
                        width: '100%',
                        minWidth: 120,
                        maxHeight: 300,
                    }}
                    onSelect={(opction) => {
                        setTagsLabel(opction)
                        tagsRef.current = opction.key
                    }}
                />
                <TouchableOpacity
                    onPress={() => {
                        changeStyleStatusBar()
                    }}
                >
                    <HStack className="items-center gap-1">
                        <AlignAndroidText
                            className="text-[--color-text-weak]"
                            style={{
                                fontSize: 12,
                                // height: Platform.OS == 'android' && i18n.language != 'en' ? 20 : 16,
                                // textAlignVertical: 'bottom',
                            }}
                        >
                            {t('swaptrade_market_price_24hchange')}
                        </AlignAndroidText>
                        <SortIcon themeType={styleStatusBar} />
                    </HStack>
                </TouchableOpacity>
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
                                {/* <Image
                                    source={item.icon}
                                    style={{
                                        width: 32,
                                        height: 32,
                                        borderRadius: 16,
                                    }}
                                    contentFit="contain"
                                    transition={1000}
                                    recyclingKey={item.symbol}
                                /> */}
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
