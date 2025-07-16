import React, { use } from 'react'
import {
    Text,
    View,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    Dimensions,
} from 'react-native'
import { formatNumber, addressAbbreviationOther } from '@/utils/utils.js'
import { isGreaterThanZero, formatNumberCustom } from '@/utils/data.js'
import { useEffect, useState, useRef } from 'react'
import { HStack, VStack } from '@/components/ui'
import Icon from '@/components/Icon'
import { useNavigation } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import SkeletonLoading from 'expo-skeleton-loading'
import { queryUsStocksList } from '@/api/us-trade'
import SortIcon from '@/assets/icon/SortIcon'
import useSortType from '@/hooks/useSortType'

const Stonks100List = () => {
    const { changeStyleStatusBar, styleStatusBar } = useSortType()
    const [refreshing, setRefreshing] = useState(false)
    const navigation = useNavigation()
    const { t } = useTranslation()
    const [stonksListLoading, setTonksListLoading] = useState(false)
    const [data, setData] = useState([])

    useEffect(() => {
        getData()
    }, [])

    const getData = () => {
        setTonksListLoading(true)
        queryUsStocksList({ page: 1, pageSize: 10 })
            .then((res) => {
                console.log('Stonks100List', res.data[0])
                setData(res.data)
            })
            .catch((err) => {
                console.log('Stonks100List', err)
            })
            .finally(() => {
                setTonksListLoading(false)
                setRefreshing(false)
            })
    }

    const refreshData = () => {
        setRefreshing(true)
        getData()
    }
    return (
        <View>
            <HStack className="items-center justify-between w-full my-4">
                <HStack className="items-center gap-1">
                    <Text className="text-[--color-text-weak] text-[14px]">全部</Text>
                    <Icon className=" text-[--color-text-weak]" size={14} icon="&#xe640;" />
                </HStack>
                <TouchableOpacity
                    onPress={() => {
                        changeStyleStatusBar()
                    }}
                >
                    <HStack className="items-center gap-1">
                        <Text className="text-[--color-text-weak] text-[14px]">价格/涨跌幅</Text>
                        <SortIcon themeType={styleStatusBar} />
                    </HStack>
                </TouchableOpacity>
            </HStack>
            {stonksListLoading ? (
                <FlatList
                    data={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]}
                    renderItem={({ item, index }) => (
                        <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                            <View className="flex flex-row items-center justify-between py-4">
                                <View className="flex-row items-center justify-between flex-1">
                                    <View className="flex flex-row items-center justify-between">
                                        <View className="flex-col gap-2">
                                            <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                                            <View className="w-28 h-3 bg-[--color-background-primary100] rounded"></View>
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
                />
            ) : (
                <FlatList
                    data={data}
                    renderItem={({ item, index }) => (
                        <TouchableOpacity
                            className="flex flex-row items-center justify-between py-4"
                            onPress={() => {
                                navigation.push('Stonks100Details', item)
                            }}
                        >
                            <View className="flex-row items-center justify-between w-1/2 ">
                                <View className="flex-col gap-2 ">
                                    <Text className="text-[14px] text-[--color-text]">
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
                                <Text className="text-[14px] text-[--color-text]">
                                    {'$' + item.price}
                                </Text>
                                <Text
                                    className={`${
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
                    ListFooterComponent={() => <View style={{ height: 30 }} />}
                    keyExtractor={(item, index) => index.toString()}
                    showsVerticalScrollIndicator={false}
                    initialNumToRender={10}
                    refreshing={refreshing}
                    onRefresh={() => {
                        refreshData()
                    }}
                />
            )}
        </View>
    )
}

export default Stonks100List
