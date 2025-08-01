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
import useThrottle from '@/hooks/useThrottle'
const ITEM_HEIGHT = 80
const envImg = process.env.EXPO_PUBLIC_APP_VARIANT
import { queryUsStocksList } from '@/api/us-trade'
import { debounce } from 'lodash-es'

const SearchStonksList = ({ navigation, close }) => {
    const { t, i18n } = useTranslation()
    const [searchText, setSearchText] = useState('') // 存储搜索框输入的内容
    const { stonkList } = useSelector((state) => state.home)
    const [loadMoreLoading, setLoadMoreLoading] = useState(false)

    const [data, setData] = useState(stonkList)
    const theme = useSelector((state) => state.user.theme)
    const [page, setPage] = useState(1)
    const [isFocus, setIsFocus] = useState(false)

    const debouncedSearch = useMemo(
        () =>
            debounce((text) => {
                console.log('实际搜索:', text)
                // API调用等操作
                fetchResults(text)
            }, 1000),
        [], // 空依赖确保只创建一次
    )

    const handleTextChange = (text) => {
        setSearchText(text)
        debouncedSearch(text) // 触发防抖函数
    }

    const fetchResults = (text) => {
        setLoadMoreLoading(true)
        console.log('[ 更多 ] >', page)

        queryUsStocksList({
            page: page,
            pageSize: 10,
            search: text,
        })
            .then((res) => {
                console.log('[ queryUsStocksList ] >', res.data.data[1])

                if (res.data.data.length && res.data.data.length > 0) {
                    setPage(page + 1)
                    setData(res.data.data)
                    // console.log('[ newDatasetStonk100ListStore ] >', newData)
                }
            })
            .catch((err) => {
                console.log('Stonks100List', err)
            })
            .finally(() => {
                setLoadMoreLoading(false)
            })
    }

    useEffect(() => {
        if (stonkList.length === 0) {
            fetchResults()
        }

        return () => debouncedSearch.cancel()
    }, [])

    return (
        <View>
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
                    onChangeText={(text) => handleTextChange(text)}
                />
            </Input>
            {loadMoreLoading ? (
                <View className="flex flex-row items-center justify-center w-full h-44 ">
                    <Spinner size="small" color="#afafaf" />
                </View>
            ) : (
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
                    // onEndReached={() => getData()}
                    onEndReachedThreshold={1}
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

export default SearchStonksList
