import React, { useMemo, useEffect, useState, useRef } from 'react'
import {
    Text,
    View,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    Dimensions,
} from 'react-native'
import { throttle, uniqBy } from 'lodash-es'
import { Image } from 'expo-image'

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
import { setStonk100ListStore } from '@/store/slices/homeslices'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
const ITEM_HEIGHT = 80
import DropdownSelector from '@/components/DropdownSelector'
const envImg = process.env.EXPO_PUBLIC_APP_VARIANT
const Stonks100List = ({ categoryPosition }) => {
    const dispatch = useDispatch()
    const theme = useSelector((state) => state.user.theme)
    const { changeStyleStatusBar, styleStatusBar } = useSortType()
    const { stonkList, stonkFavoriteChange } = useSelector((state) => state.home)
    const [refreshing, setRefreshing] = useState(false)
    const navigation = useNavigation()
    const { t } = useTranslation()
    const [stonksListLoading, setTonksListLoading] = useState(false)
    const [loadMoreLoading, setLoadMoreLoading] = useState(false)
    const items = [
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
    ]
    const [tagsLabel, setTagsLabel] = useState(items[0])
    const [tags, setTags] = useState('ALL')
    const [page, setPage] = useState(1)
    const [hasMore, setHasMore] = useState(true)
    const pageRef = useRef(1)
    const tagBar = useMemo(() => {
        return { styleStatusBar, tags }
    }, [styleStatusBar, tags])
    useEffect(() => {
        if (tags !== '' || styleStatusBar !== '' || stonkFavoriteChange) {
            console.log('useEffect triggered', { tags, styleStatusBar, stonkFavoriteChange })
            pageRef.current = 1
            getData(false)
        }
        return () => {
            loadMoreThrottled.cancel()
            pageRef.current = 1
        }
    }, [tags, styleStatusBar, stonkFavoriteChange])

    console.log('[ styleStatusBar ] >', styleStatusBar)
    console.log('[ tags ] >', tags)
    // console.log('[ pageRef.current] >', pageRef.current)
    // console.log('[ 页码] >', page)

    const loadMoreThrottled = useMemo(
        () =>
            throttle(
                () => {
                    if (loadMoreLoading || pageRef.current <= 1) return
                    setLoadMoreLoading(true)
                    getData(true)
                },
                3000,
                { leading: true },
            ), // 禁用首次立即执行
        [loadMoreLoading, pageRef.current],
    )
    const getData = (isMore) => {
        if (!hasMore && !isMore) {
            if (refreshing) return
            setRefreshing(true)
        }
        queryUsStocksList({
            page: isMore ? pageRef.current : 1,
            pageSize: 20,
            rank: styleStatusBar == 'default' ? '' : styleStatusBar,
            tags: tags == 'ALL' ? '' : tags,
            search: '',
            key: styleStatusBar == 'default' ? '' : 'todaysChangePerc',
        })
            .then((res) => {
                console.log('[ queryUsStocksList100 ] >', res.data.total)
                if (res.data.data.length && res.data.data.length > 0) {
                    if (res.data.page == 1) {
                        dispatch(setStonk100ListStore(res.data.data))
                    } else {
                        const data = [...stonkList, ...res.data.data]
                        const uniqueData = uniqBy(data, 'symbol')
                        dispatch(setStonk100ListStore(uniqueData))
                    }
                } else if (res.data?.total == 0 || !res.data?.total) {
                    dispatch(setStonk100ListStore([]))
                }

                if (res.data.total >= 20) {
                    pageRef.current = pageRef.current + 1
                }
            })
            .catch((err) => {
                console.error('Stonks100List', err)
            })
            .finally(() => {
                setRefreshing(false)
                setLoadMoreLoading(false)
                setHasMore(false)
            })
    }

    const refreshData = () => {
        pageRef.current = 1
        getData(false)
    }
    return (
        <View>
            <HStack className="items-center justify-between w-full my-4">
                <DropdownSelector
                    renderTrigger={() => (
                        <View className="flex-row items-center justify-center px-2 gap-1 min-w-20 h-8 rounded-3xl bg-[--color-background-primary100]">
                            <Text className="text-[--color-text-weak] text-[12px]">
                                {tagsLabel.label}
                            </Text>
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
                        setTags(opction.key)
                    }}
                />
                <TouchableOpacity
                    onPress={() => {
                        changeStyleStatusBar()
                    }}
                >
                    <HStack className="items-center gap-1">
                        <Text className="text-[--color-text-weak] text-[14px]">
                            {t('swaptrade_market_price_24hchange')}
                        </Text>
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
                    data={stonkList}
                    renderItem={({ item, index }) => (
                        <TouchableOpacity
                            className="flex flex-row items-center justify-between"
                            style={{ height: ITEM_HEIGHT }}
                            onPress={() => {
                                navigation.push('Stonks100Details', item)
                            }}
                        >
                            <View className="flex-row items-center w-1/2 gap-1 ">
                                <Image
                                    source={item.icon}
                                    style={{
                                        width: 32,
                                        height: 32,
                                        borderRadius: 16,
                                    }}
                                    contentFit="contain"
                                    transition={1000}
                                    cachePolicy={'disk'}
                                />
                                <View className="flex-col gap-2 ">
                                    <Text className="text-[14px] font-medium  text-[--color-text]">
                                        {item.symbol + '.D'}
                                    </Text>
                                    <View className="flex flex-row items-center">
                                        <Text className="text-[--color-text-subtle] text-[12px]">
                                            {item.name + ' - DINARI'}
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
                        <View className="items-center justify-center w-full pb-10 h-28">
                            {loadMoreLoading ? (
                                <Spinner size="small" color="#afafaf" />
                            ) : (
                                stonkList.length !== 0 && (
                                    <Text className="text-[--color-text-subtle]">
                                        {t('no_more_data')}
                                    </Text>
                                )
                            )}
                        </View>
                    }
                    ListEmptyComponent={
                        <View className="flex-col items-center justify-center flex-1">
                            <Image
                                source={theme == 'light' ? frameLightPic : frameDarkPic}
                                style={{
                                    width: 200,
                                    height: 200,
                                }}
                                contentFit="contain"
                            />
                            <Text className="text-[16px] font-medium text-center text-[--color-text]">
                                {t('colisting_list_text_nodata')}
                            </Text>
                        </View>
                    }
                    keyExtractor={(item, index) => index.toString()}
                    showsVerticalScrollIndicator={false}
                    initialNumToRender={15}
                    refreshing={refreshing}
                    onEndReached={() => {
                        loadMoreThrottled()
                    }}
                    onEndReachedThreshold={0.1}
                    getItemLayout={(data, index) => ({
                        length: ITEM_HEIGHT,
                        offset: ITEM_HEIGHT * index,
                        index,
                    })}
                    onRefresh={() => {
                        refreshData()
                    }}
                />
            )}
        </View>
    )
}

export default Stonks100List
