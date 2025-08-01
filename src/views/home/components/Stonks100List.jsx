import React, { useMemo, useEffect, useState } from 'react'
import {
    Text,
    View,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    Dimensions,
} from 'react-native'
import { throttle } from 'lodash-es'
import { Image } from 'expo-image'

import { formatNumber, addressAbbreviationOther } from '@/utils/utils.js'
import { isGreaterThanZero, formatNumberCustom } from '@/utils/data.js'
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
const ITEM_HEIGHT = 80
import DropdownMenu from '@/components/DropdownMenu'
import { getStockContractProducts } from '@/api/us-contact.js'
const envImg = process.env.EXPO_PUBLIC_APP_VARIANT
const Stonks100List = ({ categoryPosition }) => {
    const dispatch = useDispatch()

    const { changeStyleStatusBar, styleStatusBar } = useSortType()
    const { stonkList } = useSelector((state) => state.home)
    const [refreshing, setRefreshing] = useState(false)
    const navigation = useNavigation()
    const { t } = useTranslation()
    const [stonksListLoading, setTonksListLoading] = useState(false)
    const [data, setData] = useState([])
    const [page, setPage] = useState(1)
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
    const [tags, setTags] = useState('')
    const [searchValue, setSearchValue] = useState('')
    // useEffect(() => {
    //     getData()
    // }, [])
    // console.log('[ 111 ] >', stonkList)
    useEffect(() => {
        if (searchValue !== '' || tags !== '' || styleStatusBar !== '') {
            getData(false)
        }
        return () => {
            loadMoreThrottled.cancel()
        }
    }, [searchValue, tags, styleStatusBar])
    // console.log('[ styleStatusBar ] >', styleStatusBar)
    // console.log('[ tags ] >', tags)
    // console.log('[ stonksListLoading ] >', stonksListLoading)
    // console.log('[ loadMoreLoading ] >', loadMoreLoading)

    const loadMoreThrottled = useMemo(
        () =>
            throttle(
                () => {
                    if (loadMoreLoading) return
                    setLoadMoreLoading(true)
                    getData(true)
                },
                3000,
                { leading: true },
            ), // 禁用首次立即执行
        [loadMoreLoading],
    )
    const getData = (isRefresh) => {
        const nextPage = page + 1
        if (!isRefresh) {
            if (stonksListLoading) return
            setTonksListLoading(true)
            console.log('[第一] >', page)
        }
        queryUsStocksList({
            page: isRefresh ? nextPage : 1,
            pageSize: 20,
            rank: styleStatusBar == 'defauil' ? '' : styleStatusBar,
            tags: tags || '',
            search: searchValue,
        })
            .then((res) => {
                // console.log('[ queryUsStocksList ] >', res.data.data[1])

                if (res.data.data.length && res.data.data.length > 0) {
                    if (!isRefresh) {
                        dispatch(setStonk100ListStore(res.data.data))
                        setPage(page + 1)
                    } else {
                        dispatch(setStonk100ListStore([...stonkList, ...res.data.data]))
                    }
                    // console.log('[ newDatasetStonk100ListStore ] >', newData)
                }
            })
            .catch((err) => {
                console.log('Stonks100List', err)
            })
            .finally(() => {
                setTonksListLoading(false)
                setRefreshing(false)
                setLoadMoreLoading(false)
            })
    }

    // const loadMore = useThrottle(() => {
    //     if (!loadMoreLoading) {
    //         const nextPage = page + 1
    //         setLoadMoreLoading(true)
    //         console.log('[ 111 ] >', page)
    //         queryUsStocksList({ page: nextPage, pageSize: 20 })
    //             .then((newData) => {
    //                 if (newData.length && newData.length > 0) {
    //                     setPage(nextPage)
    //                     console.log('[ newDatasetStonk100ListStore ] >', newData)
    //                     dispatch(setStonk100ListStore([...stonkList, ...newData]))
    //                 }
    //             })
    //             .catch((error) => {
    //                 console.log('[ error ] >', error)
    //             })
    //             .finally(() => {
    //                 setLoadMoreLoading(false)
    //             })
    //     }
    // }, 3000)

    const refreshData = () => {
        console.log('[ 222 ] >', 222)
        setPage(1)
        setRefreshing(true)
        getData(false)
    }
    return (
        <View>
            <HStack className="items-center justify-between w-full my-4">
                <DropdownMenu
                    trigger={({ ...props }) => (
                        <TouchableOpacity {...props}>
                            <HStack className="items-center gap-1">
                                <Text className="text-[--color-text-weak] text-[14px]">
                                    {tagsLabel.label}
                                </Text>
                                <Icon
                                    className=" text-[--color-text-weak]"
                                    size={14}
                                    icon="&#xe640;"
                                />
                            </HStack>
                        </TouchableOpacity>
                    )}
                    placement={categoryPosition}
                    className="bg-[--bg-color]"
                    options={items}
                    defaultSelectedKey={tagsLabel.key}
                    itemElement="Text"
                    onSelect={(key, opction) => {
                        setTagsLabel(opction)
                        setTags(key)
                        // console.log('选中:', key, opction)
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
            {stonkList.length === 0 || stonksListLoading ? (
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
                                    cachePolicy={envImg == 'development' ? 'none' : 'disk'}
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
                        <View className="items-center justify-center w-full h-28">
                            {loadMoreLoading ? (
                                <Spinner size="small" color="#afafaf" />
                            ) : (
                                <Text className="text-[--color-text-subtle]">没有更多了</Text>
                            )}
                        </View>
                    }
                    keyExtractor={(item, index) => index.toString()}
                    showsVerticalScrollIndicator={false}
                    initialNumToRender={15}
                    refreshing={refreshing}
                    onEndReached={() => loadMoreThrottled()}
                    onEndReachedThreshold={1}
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
