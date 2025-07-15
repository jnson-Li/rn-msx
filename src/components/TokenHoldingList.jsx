import { Text, View, Image, FlatList, TouchableOpacity } from 'react-native'
import Icon from '@/components/Icon'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { HStack, VStack } from '@/components/ui'
import { useEffect, useState } from 'react'

const TokenHoldingList = ({ data = [] }) => {
    const { t } = useTranslation()

    return (
        <>
            <View className="flex-row w-full py-2 px-1">
                <Text className="flex-1 text-[12px] text-[--color-text-subtle]">{t('account_asset')}</Text>
                <Text className="flex-[1.2] text-[12px] text-[--color-text-subtle] text-center">{t('commonall_enterfield_title_price')}</Text>
                <Text className="flex-1 text-[12px] text-[--color-text-subtle] text-right">{t('account_balance')}</Text>
            </View>

            <FlatList
                data={data}
                renderItem={({ item }) => (
                    <View className="flex-row items-center py-3 px-1">
                        {/* 左侧 */}
                        <View className="flex-1 flex-row items-center">
                            <Image
                                source={{ uri: item.img }}
                                className="w-8 h-8 rounded-full mr-2"
                            />
                            <Text className="text-[14px] text-[--color-text]">{item.symbol}</Text>
                        </View>

                        {/* 中间 */}
                        <View className="flex-[1.2] items-center">
                            <Text className="text-[14px] text-[--color-text]">${parseFloat(item.price).toFixed(4)}</Text>
                            <Text
                                className={`text-[12px] ${item.change.startsWith('-') ? 'text-red-500' : 'text-green-500'}`}
                            >
                                {item.change}%
                            </Text>
                        </View>

                        {/* 右侧 */}
                        <View className="flex-1 items-end">
                            <Text className="text-[14px] text-[--color-text]">{item.balance}</Text>
                            <Text className="text-[12px] text-[--color-text-subtle]">${item.value.toFixed(2)}</Text>
                        </View>
                    </View>
                )}
                keyExtractor={(item, index) => item.ca + index}
                showsVerticalScrollIndicator={false}
            />
        </>
    )
}


export default TokenHoldingList
