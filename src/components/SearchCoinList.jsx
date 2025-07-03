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
import avatar from '@/assets/images/avatar.png'
import SOL from '@/assets/images/chain-logo/SOL.png'
import { useEffect, useState, useRef } from 'react'
import { HStack, VStack } from '@/components/ui'
import { Input, InputField } from '@/components/ui'
import Icon from '@/components/Icon'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'

const SearchCoinList = () => {
    const { t, i18n } = useTranslation()

    const [data, setData] = useState([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    const theme = useSelector((state) => state.user.theme)

    return (
        <View>
            <Input
                className=" mb-4 mx-4 rounded-3xl bg-[--color-background-primary100]"
                variant="outline"
                size="md"
                isDisabled={false}
                isInvalid={false}
                isReadOnly={false}
            >
                <Icon size={20} className="ml-4 text-[--color-text]" icon="&#xe620;" />
                <InputField
                    className="text-[--color-text-subtle]"
                    placeholderTextColor={
                        theme == 'dark'
                            ? jsTheme.dark.colorTextSubtle
                            : jsTheme.light.colorTextSubtle
                    }
                    placeholder={t('commonall_search_fieldtext_search')}
                />
            </Input>
            <Text className="text-[--color-text] text-[12px] my-4 font-[500] ml-4">热门搜索</Text>
            {data.map((item, index) => (
                <View key={index} className="flex flex-row items-center justify-between px-5 py-4">
                    <View className="flex-row items-center justify-between flex-1">
                        <View className="flex flex-row items-center justify-between">
                            <View className="relative mr-2">
                                <Image
                                    source={avatar}
                                    style={{
                                        width: 32,
                                        height: 32,
                                        borderRadius: 16,
                                    }}
                                />
                                <Image
                                    source={SOL}
                                    style={{
                                        position: 'absolute',
                                        bottom: 0,
                                        right: 0,
                                        width: 12,
                                        height: 12,
                                        borderRadius: 10,
                                    }}
                                    contentFit="contain"
                                />
                            </View>
                            <View className="flex-col">
                                <Text className="text-[14px] text-[--color-text]">Fullsend</Text>
                                <View className="flex flex-row items-center">
                                    <Text className="text-[--color-text-subtle] text-[12px]">
                                        AshG5m...pump
                                    </Text>
                                </View>
                            </View>
                        </View>
                    </View>
                    <VStack className="items-center justify-end">
                        <Text className="text-[14px] text-[--color-text]">$0.041956</Text>
                        <Text className="text-[12px] text-[--color-text]">9,999.99%</Text>
                    </VStack>
                </View>
            ))}
            {/* <FlatList
                data={data}
                renderItem={({ item, index }) => (
                    <View className="flex flex-row items-center justify-between px-5 py-4">
                        <View className="flex-row items-center justify-between flex-1">
                            <View className="flex flex-row items-center justify-between">
                                <View className="relative mr-2">
                                    <Image
                                        source={avatar}
                                        style={{
                                            width: 32,
                                            height: 32,
                                            borderRadius: 16,
                                        }}
                                    />
                                    <Image
                                        source={SOL}
                                        style={{
                                            position: 'absolute',
                                            bottom: 0,
                                            right: 0,
                                            width: 12,
                                            height: 12,
                                            borderRadius: 10,
                                        }}
                                        contentFit="contain"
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
                                    </View>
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
            /> */}
        </View>
    )
}

export default SearchCoinList
