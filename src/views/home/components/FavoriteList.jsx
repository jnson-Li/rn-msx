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
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
import { formatNumber, addressAbbreviationOther } from '@/utils/utils.js'
import { HStack, VStack, Spinner } from '@/components/ui'
import Icon from '@/components/Icon'
import { useNavigation } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import SkeletonLoading from 'expo-skeleton-loading'
import { queryUsStocksList } from '@/api/us-trade'
import SortIcon from '@/assets/icon/SortIcon'
import useSortType from '@/hooks/useSortType'
import { useSelector, useDispatch } from 'react-redux'
import { setStonkFavoriteListStore } from '@/store/slices/homeslices'
import { useIsFocused } from '@react-navigation/native'
import AlignAndroidText from '@/components/AlignAndroidText'

const ITEM_HEIGHT = 80
import DropdownSelector from '@/components/DropdownSelector'
const envImg = process.env.EXPO_PUBLIC_APP_VARIANT
const FavoriteList = ({ categoryPosition }) => {
    const dispatch = useDispatch()
    const theme = useSelector((state) => state.user.theme)
    const isFocused = useIsFocused()

    const { changeStyleStatusBar, styleStatusBar } = useSortType()
    const [stonkFavoriteList, setStonkFavoriteList] = useState([])
    const [refreshing, setRefreshing] = useState(false)
    const navigation = useNavigation()
    const { t, i18n } = useTranslation()
    const tagsRef = useRef('ALL')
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
    const timerAccectRef = useRef(null) // 定时器引用
    // const pageRef = useRef(50)

    const styleStatusBarRef = useRef(styleStatusBar)
    const isMountedRef = useRef(true)

    const [hasMore, setHasMore] = useState(true)
    useEffect(() => {
        styleStatusBarRef.current = styleStatusBar
    }, [styleStatusBar])

    useEffect(() => {
        isMountedRef.current = true
        getData('type')
        if (!hasMore && stonkFavoriteList.length == 0) {
            if (timerAccectRef.current) {
                clearInterval(timerAccectRef.current)
                timerAccectRef.current = null
            }
            return
        }
        if (isFocused && !timerAccectRef.current) {
            timerAccectRef.current = setInterval(() => {
                if (isMountedRef.current) {
                    getData('interval')
                }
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
            isMountedRef.current = false
        }
        return () => {
            isMountedRef.current = false
            if (timerAccectRef.current) {
                clearInterval(timerAccectRef.current)
                timerAccectRef.current = null
            }
        }
    }, [isFocused, tagsRef.current, hasMore, styleStatusBarRef.current, stonkFavoriteList.length])

    // console.log('[ styleStatusBar ] >', styleStatusBar)
    // console.log('[ tags ] >', tags)
    // console.log('[ stonkFavorite-store1111 ] >', stonkFavoriteList)
    console.log('[ RWA关注定时器 ] >', timerAccectRef.current)

    const getData = useCallback(
        (isMore) => {
            if (refreshing) return
            queryUsStocksList({
                page: 1,
                pageSize: 200,
                rank: styleStatusBarRef.current == 'default' ? '' : styleStatusBarRef.current,
                tags: tagsRef.current == 'ALL' ? '' : tagsRef.current,
                search: '',
                is_favorite: 1,
                key: styleStatusBarRef.current == 'default' ? '' : 'todaysChangePerc',
            })
                .then((res) => {
                    if (!isMountedRef.current) return
                    console.log('[ RWA关注列表 ] >', typeof res.data?.total)
                    if (res.data.data.length && res.data.data.length > 0) {
                        setStonkFavoriteList(res.data.data)
                        // pageRef.current = res.data.data.length
                    } else {
                        setStonkFavoriteList([])
                        // pageRef.current = 0
                    }

                    // console.log('[ isMore ] >', isMore)
                    // if (res.data?.total >= 0 && isMore !== 'interval') {
                    //     totalRef.current = res.data?.total
                    // }
                })
                .catch((err) => {
                    console.error('RWA关注', err)
                })
                .finally(() => {
                    setRefreshing(false)
                    setHasMore(false)
                })
        },
        [tagsRef.current, styleStatusBarRef.current, setStonkFavoriteList, refreshing, hasMore],
    )

    const refreshData = () => {
        setRefreshing(true)
        getData('refresh')
    }
    return (
        <View className="flex-1">
            <HStack className="items-center justify-between w-full my-4">
                <DropdownSelector
                    renderTrigger={() => (
                        <View className="flex-row items-center justify-center px-2 gap-1 min-w-20 h-8 rounded-3xl bg-[--color-background-primary100]">
                            <AlignAndroidText className="text-[--color-text-weak] text-[12px]">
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
                        maxHeight: 350,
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
                        <AlignAndroidText className="text-[--color-text-weak] text-[12px]">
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
                <FlatList
                    data={stonkFavoriteList}
                    renderItem={({ item, index }) => (
                        <TouchableOpacity
                            className="flex flex-row items-center justify-between"
                            style={{ height: ITEM_HEIGHT }}
                            onPress={() => {
                                navigation.navigate('Stonks100Details', item)
                            }}
                        >
                            <View className="flex-row items-center w-1/2 gap-3 ">
                                <Image
                                    source={item.icon}
                                    style={{
                                        width: 32,
                                        height: 32,
                                        borderRadius: 16,
                                    }}
                                    contentFit="contain"
                                    transition={1000}
                                    cachePolicy={envImg == 'development' ? 'none' : 'disk'}
                                />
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
                        !hasMore && (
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
                        )
                    }
                    keyExtractor={(item, index) => index.toString()}
                    showsVerticalScrollIndicator={false}
                    initialNumToRender={10}
                    maxToRenderPerBatch={5}
                    windowSize={5}
                    // onEndReached={() => loadMoreThrottled()}
                    onEndReachedThreshold={0.1}
                    getItemLayout={(data, index) => ({
                        length: ITEM_HEIGHT,
                        offset: ITEM_HEIGHT * index,
                        index,
                    })}
                    refreshControl={
                        <RefreshControl
                            tintColor="#d9d9d9"
                            refreshing={refreshing}
                            onRefresh={() => {
                                refreshData()
                            }}
                        />
                    }
                />
            )}
        </View>
    )
}

export default FavoriteList
