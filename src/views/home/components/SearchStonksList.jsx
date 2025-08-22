import React from 'react'
import {
    Text,
    View,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    Dimensions,
} from 'react-native'
import { Image } from 'expo-image'
import { useEffect, useState, useMemo } from 'react'
import { HStack, VStack, Spinner } from '@/components/ui'
import { Input, InputField } from '@/components/ui'
import Icon from '@/components/Icon'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { formatNumber, addressAbbreviationOther } from '@/utils/utils.js'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
const ITEM_HEIGHT = 80
const envImg = process.env.EXPO_PUBLIC_APP_VARIANT
import { queryUsStocksList } from '@/api/us-trade'
import { debounce, throttle, uniqBy } from 'lodash-es'

const SearchStonksList = ({ navigation, close }) => {
    const { t, i18n } = useTranslation()
    const [searchText, setSearchText] = useState('') // 存储搜索框输入的内容
    const { stonkList } = useSelector((state) => state.home)
    const [loadMoreLoading, setLoadMoreLoading] = useState(false)
    const [refreshing, setRefreshing] = useState(false)
    const [data, setData] = useState(stonkList)
    const theme = useSelector((state) => state.user.theme)
    const [page, setPage] = useState(1)
    const [isFocus, setIsFocus] = useState(false)
    const [firstLoading, setFirstLoading] = useState(true)
    const debouncedSearch = useMemo(
        () =>
            debounce((text) => {
                console.log('实际搜索:', searchText)
                if (!firstLoading) {
                    if (firstLoading) return
                    setRefreshing(true)
                }

                fetchResults(text, false)
            }, 1000),
        [searchText], // 空依赖确保只创建一次
    )

    const loadMoreThrottled = useMemo(
        () =>
            throttle(
                () => {
                    if (loadMoreLoading || page <= 1 || data.length < 20) return
                    setLoadMoreLoading(true)
                    fetchResults('', true)
                },
                3000,
                { leading: true },
            ),
        [loadMoreLoading, page],
    )

    const handleTextChange = (text, isMore) => {
        setSearchText(text)
        // debouncedSearch(text)
    }

    const fetchResults = (text, isMore) => {
        console.log('[ 更多 ] >', isMore)
        const newPage = !isMore ? 1 : page
        queryUsStocksList({
            page: newPage,
            pageSize: 20,
            search: searchText || '',
        })
            .then((res) => {
                console.log('[ Stonks100搜索List数据 ] >', res.data.total)

                if (res.data.data.length && res.data.data.length > 0) {
                    if (newPage > 1) {
                        const newData = [...data, ...res.data.data]
                        const uniqueData = uniqBy(newData, 'symbol')
                        setData(uniqueData)
                    } else {
                        setData(res.data.data)
                    }
                    // console.log('[ newDatasetStonk100ListStore ] >', newData)
                } else {
                    setData([])
                }
                if (res.data.total >= 20) {
                    setPage((pre) => {
                        if (!isMore) {
                            return 2
                        } else {
                            return pre + 1
                        }
                    })
                } else {
                    setPage(1)
                }
            })
            .catch((err) => {
                console.error('Stonks100搜索List', err)
            })
            .finally(() => {
                setRefreshing(false)
                setLoadMoreLoading(false)
                setFirstLoading(false)
            })
    }

    useEffect(() => {
        // fetchResults()
        debouncedSearch()
        return () => {
            debouncedSearch.cancel()
            loadMoreThrottled.cancel()
        }
    }, [searchText])

    return (
        <View className="h-full">
            <Input
                className={`mb-4 rounded-3xl h-12 bg-[--color-background-primary100] ${isFocus ? '' : 'border-0'} `}
                variant="outline"
                size="md"
                isDisabled={false}
                isInvalid={false}
                isReadOnly={false}
                onFocus={() => setIsFocus(true)}
                onBlur={() => setIsFocus(false)}
            >
                <Icon size={20} className="ml-4 text-[--color-text]" icon="&#xe620;" />
                <InputField
                    className="text-[--color-text-subtle]"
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

            <FlatList
                data={data}
                renderItem={({ item, index }) => (
                    <TouchableOpacity
                        className="flex flex-row items-center justify-between"
                        style={{ height: ITEM_HEIGHT }}
                        onPress={() => {
                            close()
                            navigation.navigate('Stonks100Details', item)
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
                                cachePolicy={'none'}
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
                    <View className="items-center justify-center w-full h-24">
                        {loadMoreLoading ? (
                            <Spinner size="small" color="#afafaf" />
                        ) : (
                            data.length !== 0 && (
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
                keyExtractor={(item, index) => item?.symbol}
                showsVerticalScrollIndicator={false}
                initialNumToRender={15}
                refreshing={refreshing}
                onRefresh={() => {
                    debouncedSearch()
                }}
                onEndReached={() => loadMoreThrottled()}
                onEndReachedThreshold={0.1}
                getItemLayout={(data, index) => ({
                    length: ITEM_HEIGHT,
                    offset: ITEM_HEIGHT * index,
                    index,
                })}
            />
            <View className="w-full h-1/6"></View>
        </View>
    )
}

export default SearchStonksList
