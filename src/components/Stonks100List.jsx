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

import { useEffect, useState, useRef } from 'react'
import { HStack, VStack } from '@/components/ui'
import Icon from '@/components/Icon'

import SortIcon from '@/components/SortIcon'
import useSortType from '@/hooks/useSortType'

const Stonks100List = () => {
    const { changeStyleStatusBar, styleStatusBar } = useSortType()
    const [data, setData] = useState([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])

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
                    <HStack>
                        <Text className="text-[--color-text-weak] text-[14px]">价格/涨跌幅</Text>
                        <SortIcon themeType={styleStatusBar} />
                    </HStack>
                </TouchableOpacity>
            </HStack>
            <FlatList
                data={data}
                renderItem={({ item, index }) => (
                    <View className="flex flex-row items-center justify-between py-4">
                        <View className="flex-row items-center justify-between flex-1">
                            <View className="flex-col">
                                <Text className="text-[14px] text-[--color-text]">Fullsend</Text>
                                <View className="flex flex-row items-center">
                                    <Text className="text-[--color-text-subtle] text-[12px]">
                                        AshG5m...pump
                                    </Text>
                                </View>
                            </View>
                        </View>
                        <VStack className="items-center justify-end">
                            <Text className="text-[14px] text-[--color-text]">$0.041956</Text>
                            <Text className="text-[12px] text-[--color-text]">9,999.99%</Text>
                        </VStack>
                    </View>
                )}
                keyExtractor={(item, index) => index.toString()}
                showsVerticalScrollIndicator={false}
            />
        </View>
    )
}

export default Stonks100List
