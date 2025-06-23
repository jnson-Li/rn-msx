import { Text, View, Image, FlatList, TouchableOpacity } from 'react-native'
import Icon from '@/components/Icon'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { HStack, VStack } from '@/components/ui'
import { useEffect, useState } from 'react'

const TokenList = () => {
    const { t, i18n } = useTranslation()
    const [data, setData] = useState([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])

    return (
        <>
            <View className="flex-row items-center justify-between w-full ">
                <View className="flex-row items-center justify-between w-44">
                    <View className="flex flex-row items-center h-6 gap-1 ">
                        <Text className="text-[12px] text-[--color-text-weak]">
                            {t('swaptrade_charts_tab_24h')}
                        </Text>
                        <Icon
                            className="leading-7 text-[--color-text-weak]"
                            size={14}
                            icon="&#xe640;"
                        />
                    </View>
                    <Text className="h-4 border-r border-[--color-text-weak]"></Text>
                    <View className="flex flex-row items-center h-6 gap-1">
                        <Icon
                            className="leading-7 text-[--color-text-weak]"
                            size={14}
                            icon="&#xe619;"
                        />
                        <Text className="text-[12px] text-[--color-text-weak]">
                            {t('swaptrade_market_segmentedctl_trending')}
                        </Text>
                        <Icon
                            className="leading-7 text-[--color-text-subtle]"
                            size={14}
                            icon="&#xe640;"
                        />
                    </View>
                </View>
                <View className="flex-row items-center justify-center w-14 h-8 rounded-3xl bg-[--color-background-primary100]">
                    <Image
                        source={require('../assets/images/small-picture.png')}
                        className="w-4"
                        resizeMode="contain"
                    />
                    <Icon
                        className="leading-7 text-[--color-text-subtle]"
                        size={14}
                        icon="&#xe62a;"
                    />
                </View>
            </View>
            <View className="flex-row w-full py-4">
                <View className="flex-row items-center justify-between flex-1">
                    <Text className="text-[--color-text-subtle] text-[12px]">
                        {t('swaptrade_market_item_name')}
                    </Text>
                    <HStack className="items-center">
                        <Text className="text-[--color-text-subtle] text-[12px]">
                            {t('commonall_enterfield_title_price')}
                        </Text>
                        <VStack>
                            <Icon
                                size={16}
                                className="rotate-[180deg] mb-[-4px] text-[--color-text-subtle]"
                                icon="&#xe62a;"
                            />
                            <Icon
                                size={16}
                                className="text-[--color-text-subtle] mt-[-4px]"
                                icon="&#xe62a;"
                            />
                        </VStack>
                    </HStack>
                </View>
                <View className="flex-row items-center justify-end w-32 ">
                    <Text className="text-[--color-text-subtle] text-[12px]">
                        {t('ok_component_okline_common_change')}
                    </Text>
                    <VStack>
                        <Icon
                            size={16}
                            className="rotate-[180deg] mb-[-4px] text-[--color-text-subtle]"
                            icon="&#xe62a;"
                        />
                        <Icon
                            size={16}
                            className="text-[--color-text-subtle]  mt-[-4px]"
                            icon="&#xe62a;"
                        />
                    </VStack>
                </View>
            </View>
            <FlatList
                data={data}
                renderItem={({ item, index }) => (
                    <View className="flex flex-row items-center justify-between py-4">
                        <View className="flex-row items-center justify-between flex-1">
                            <View className="flex flex-row items-center justify-between">
                                <View className="relative mr-2">
                                    <Image
                                        source={require('../assets/images/avatar.png')}
                                        className="w-8 h-8 rounded-full"
                                    />
                                    <Image
                                        source={require('../assets/images/small-picture.png')}
                                        className="absolute bottom-0 right-0 w-4 h-4"
                                        resizeMode="contain"
                                    />
                                </View>
                                <View className="flex-col">
                                    <Text className="text-[14px] text-[--color-text]">
                                        Fullsend
                                    </Text>
                                    <View className="flex flex-row items-center">
                                        <Text className="text-[--color-text-subtle] text-[12px]">
                                            AshG5m...pump
                                        </Text>
                                        <Icon
                                            icon="&#xe624;"
                                            className="text-[--color-text-subtle]"
                                        />
                                    </View>
                                </View>
                            </View>
                            <Text className="text-[14px] text-[--color-text]">$0.041956</Text>
                        </View>
                        <View className="flex-row justify-end w-32">
                            <Text className="text-end text-[--color-text]">9,999.99%</Text>
                        </View>
                    </View>
                )}
                keyExtractor={(item, index) => index.toString()}
                showsVerticalScrollIndicator={false}
            />
        </>
    )
}

export default TokenList
