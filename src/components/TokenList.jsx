import { Text, View, FlatList, TouchableOpacity } from 'react-native'
import { Image } from 'expo-image'

import Icon from '@/components/Icon'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { HStack, VStack } from '@/components/ui'
import { useEffect, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import DropdownSelector from './DropdownSelector'
import SOL from '@/assets/images/chain-logo/SOL.png'
import SortIcon from '@/components/SortIcon'
import useSortType from '@/hooks/useSortType'

import { jsTheme } from '../theme/jstheme'
const TokenList = (props) => {
    const { t, i18n } = useTranslation()
    const [data, setData] = useState([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])

    const theme = useSelector((state) => state.user.theme)

    const handleSelection = (option) => {
        console.log('Selected:', option.value)
    }

    return (
        <View className="flex-1">
            <View className="flex-row items-center justify-between w-full">
                <View className="flex-row items-center justify-between w-44">
                    <View className="flex flex-row items-center h-6 gap-1 ">
                        <Text className="text-[12px] text-[--color-text-weak]">
                            {t('swaptrade_charts_tab_24h')}
                        </Text>
                        <Icon className=" text-[--color-text-weak]" size={14} icon="&#xe640;" />
                    </View>
                    <Text className="h-4 border-r border-[--color-text-weak]"></Text>
                    <View className="flex flex-row items-center h-6 gap-1">
                        <Icon className="text-[--color-text-weak]" size={14} icon="&#xe619;" />
                        <Text className="text-[12px] text-[--color-text-weak]">
                            {t('swaptrade_market_segmentedctl_trending')}
                        </Text>
                        <Icon className="text-[--color-text-subtle]" size={14} icon="&#xe640;" />
                    </View>
                </View>

                <DropdownSelector onSelect={handleSelection} isVisible={props} />
            </View>

            <View className="flex-row w-full py-4">
                <View className="flex-row items-center justify-between flex-1">
                    <Text className="text-[--color-text-subtle] text-[12px]">
                        {t('swaptrade_market_item_name')}
                    </Text>
                    {/* <TouchableOpacity
                        onPress={() => {
                            changeStyleStatusBar()
                        }}
                    >
                        <HStack className="items-center">
                            <Text className="text-[--color-text-subtle] text-[12px]">
                                {t('commonall_enterfield_title_price')}
                            </Text>

                            <SortIcon themeType={styleStatusBar} />
                        </HStack>
                    </TouchableOpacity> */}
                    <ListTitle title={t('commonall_enterfield_title_price')} />
                </View>
                {/* <TouchableOpacity
                    onPress={() => {
                        changeStyleStatusBar()
                    }}
                >
                    <View className="flex-row items-center justify-end w-32 ">
                        <Text className="text-[--color-text-subtle] text-[12px]">
                            {t('ok_component_okline_common_change')}
                        </Text>

                        <SortIcon themeType={styleStatusBar} />
                    </View>
                </TouchableOpacity> */}
                <ListTitle
                    title={t('ok_component_okline_common_change')}
                    className="justify-end w-32"
                />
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
        </View>
    )
}

const ListTitle = ({ title, className }) => {
    const { t, i18n } = useTranslation()
    const { changeStyleStatusBar, styleStatusBar } = useSortType()

    return (
        <TouchableOpacity
            onPress={() => {
                changeStyleStatusBar()
            }}
        >
            <HStack className={`items-center ${className}`}>
                <Text className="text-[--color-text-subtle] text-[12px]">{title}</Text>

                <SortIcon themeType={styleStatusBar} />
            </HStack>
        </TouchableOpacity>
    )
}

export default TokenList
