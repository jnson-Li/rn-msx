import { Text, View, FlatList, TouchableOpacity } from 'react-native'
import { Image } from 'expo-image'
import SkeletonLoading from 'expo-skeleton-loading'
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
import TimeSelector from './TimeSelector'
import { formatNumber, addressAbbreviationOther } from '@/utils/utils.js'
import { isGreaterThanZero, formatNumberCustom } from '@/utils/data.js'
import useCopyText from '@/hooks/useCopyText'
import loadingImg from '@/assets/images/loading.gif'
const envImg = process.env.EXPO_PUBLIC_APP_VARIANT

import { jsTheme } from '../theme/jstheme'
const TokenList = (props) => {
    const { t, i18n } = useTranslation()
    const [data, setData] = useState([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    const [copiedText, setCopiedText] = useState('')

    const { copyToClipboard, isCopied, closeAlert } = useCopyText()

    const theme = useSelector((state) => state.user.theme)
    // console.log('[ props ] >', props.data)
    const handleSelection = (option) => {}

    return (
        <View className="flex-1">
            <View className="flex-row items-center justify-between w-full">
                <View className="flex-row items-center justify-between w-44">
                    <TimeSelector isVisible={props} />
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

                    <ListTitle title={t('commonall_enterfield_title_price')} />
                </View>

                <ListTitle
                    title={t('ok_component_okline_common_change')}
                    className="justify-end w-32"
                />
            </View>
            {props.isLoading ? (
                <FlatList
                    data={data}
                    renderItem={({ item, index }) => (
                        <SkeletonLoading background={'#adadad'} highlight={'#ffffff'}>
                            <View className="flex flex-row items-center justify-between py-4">
                                <View className="flex-row items-center justify-between flex-1">
                                    <View className="flex flex-row items-center justify-between">
                                        <View className="relative mr-2 w-10 h-10 bg-[--color-background-primary100] rounded-full "></View>
                                        <View className="flex-col gap-1">
                                            <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                                            <View className="w-28 h-3 bg-[--color-background-primary100] rounded"></View>
                                        </View>
                                    </View>
                                    <View className="h-4 w-20 bg-[--color-background-primary100] rounded"></View>
                                </View>
                                <View className="items-end w-32 h-4">
                                    <View className="w-12 h-4 bg-[--color-background-primary100] rounded"></View>
                                </View>
                            </View>
                        </SkeletonLoading>
                    )}
                    keyExtractor={(item, index) => index.toString()}
                    showsVerticalScrollIndicator={false}
                />
            ) : (
                <FlatList
                    data={props.data}
                    renderItem={({ item, index }) => (
                        <View className="flex flex-row items-center justify-between py-4">
                            <View className="flex-row items-center justify-between flex-1">
                                <View className="flex flex-row items-center justify-between">
                                    <View className="relative mr-2">
                                        <Image
                                            source={item.type}
                                            style={{
                                                width: 32,
                                                height: 32,
                                                borderRadius: 16,
                                            }}
                                            placeholder={loadingImg}
                                            contentFit="contain"
                                            transition={1000}
                                            cachePolicy={envImg == 'development' ? 'none' : 'disk'}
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
                                            {item.attributes.name}
                                        </Text>
                                        <View className="flex flex-row items-center">
                                            <Text className="text-[--color-text-subtle] text-[12px]">
                                                {addressAbbreviationOther(item.attributes.address)}
                                            </Text>

                                            <TouchableOpacity
                                                onPress={() => {
                                                    copyToClipboard(item.attributes.address)
                                                }}
                                            >
                                                <Icon
                                                    icon="&#xe624;"
                                                    className="text-[--color-text-subtle]"
                                                />
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                </View>
                                <Text className="text-[14px] text-[--color-text]">{`$${formatNumberCustom(
                                    item?.attributes?.base_token_price_usd,
                                )}`}</Text>
                            </View>
                            <View className="flex-row justify-end w-32">
                                <Text
                                    className={`${
                                        isGreaterThanZero(
                                            item?.attributes?.price_change_percentage?.h24,
                                        ) > 0
                                            ? 'text-[--color-text-up]'
                                            : 'text-[--color-text-down]'
                                    }`}
                                >
                                    {item?.attributes?.price_change_percentage?.h24 > 0 ? '+' : ''}
                                    {formatNumber(
                                        item?.attributes?.price_change_percentage?.h24,
                                        2,
                                    )}
                                    %
                                </Text>
                            </View>
                        </View>
                    )}
                    keyExtractor={(item, index) => item.id}
                    showsVerticalScrollIndicator={false}
                />
            )}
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
