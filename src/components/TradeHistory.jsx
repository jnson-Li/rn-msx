import { Text, View, Image, FlatList, TouchableOpacity } from 'react-native'
import Icon from '@/components/Icon'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { HStack, VStack } from '@/components/ui'
import { useEffect, useState } from 'react'

const TradeHistory = () => {
    const { t, i18n } = useTranslation()
    const [data, setData] = useState([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])

    return (
        <>
            <View className="flex-row w-full py-2 px-1">
                <Text className="flex-1 text-[12px] text-[--color-text-subtle]">
                    {t('history_trade')}
                </Text>
                <Text className="flex-[1.2] text-[12px] text-[--color-text-subtle] text-center">
                    {t('history_time')}
                </Text>

                <Text className="flex-1 text-[12px] text-[--color-text-subtle] text-right">
                    {t('history_amount')}
                </Text>
            </View>
            <View style={{ flex: 1 }}>
                <FlatList
                    data={data}
                    renderItem={({ item }) => (
                        <View className="flex-row items-center py-3 px-1">
                            <View className="flex-1 flex-row items-center">
                                <Image
                                    source={require('../assets/images/avatar.png')}
                                    className="w-8 h-8 rounded-full z-0"
                                />
                                <Image
                                    source={require('../assets/images/avatar.png')}
                                    className="w-8 h-8 rounded-full -ml-4 z-10"
                                />
                                <View className="flex-col">
                                    <Text className="text-[14px] text-[--color-text] ml-2">
                                        交易
                                    </Text>
                                    <View className="flex flex-row items-center">
                                        <Text className="text-[--color-text-subtle] text-[12px] ml-2">
                                            Fullsend→Sol
                                        </Text>
                                    </View>
                                </View>
                            </View>
                            <VStack>
                                <View className="flex-[1.2] items-center">
                                    <Text className="text-[12px] text-[--color-text]">2026-06-06</Text>
                                </View>
                                <View className="flex-[1.2] items-center">
                                    <Text className="text-[12px] text-[--color-text]">14:36:35</Text>
                                </View>
                            </VStack>
                            <View className="flex-1 items-end">
                                <Text
                                    className={`text-[12px] ${'+'.startsWith('-') ? 'text-red-500' : 'text-green-500'
                                        }`}
                                >
                                    +1623.2342 USDT
                                </Text>
                                <Text className="text-[12px] text-[--color-text-subtle]">-209.9478 Fullsend</Text>
                            </View>
                        </View>
                    )}
                    keyExtractor={(item, index) => index.toString()}
                    showsVerticalScrollIndicator={false}
                />
            </View>
        </>
    )
}

export default TradeHistory
