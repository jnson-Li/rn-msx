import { Text, View, Image, FlatList, TouchableOpacity } from 'react-native'
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import { HStack, VStack } from '@/components/ui'
import { useSelector, useDispatch } from 'react-redux'
import Icon from '@/components/Icon'
import logo from '@/assets/images/other-logo.png'
import logoDark from '@/assets/images/other-logo-dark.png'
import { Get } from '@/api/request'

export default function HomePage() {
    const { t, i18n } = useTranslation()
    const theme = useSelector((state) => state.user.theme)

    const [data, setData] = useState([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])

    useEffect(() => {
        fetchData()
    }, [])

    const fetchData = async () => {
        const res = await Get(`/api/v1/home/index/501/1/1`)
        // console.log('res', res.data)
    }

    return (
        <SafeAreaView className="h-full w-full bg-[--bg-color] text-[--color-text] px-4">
            <View className="flex-row items-center justify-between h-12 ">
                <Image
                    source={theme == 'light' ? logo : logoDark}
                    className="w-44"
                    resizeMode="contain"
                />
                <Icon size={20} className=" text-[--color-text]" icon="&#xe625;" />
            </View>
            <HStack className="items-center w-full gap-2 mt-4 mb-2">
                <Text className="text-[--color-text] text-[14px]">钱包A - STONKS100</Text>
                <Icon size={22} className=" text-[--color-text]" icon="&#xe62a;" />
                <Icon size={18} className=" text-[--color-text]" icon="&#xe624;" />
            </HStack>
            <HStack className="w-full my-2">
                <Text className="text-[--color-text] text-[32px] font-semibold">$7,158.661451</Text>
            </HStack>
            <HStack className="w-full gap-2 mt-2">
                <Text className="text-[#3B8356] text-[14px]">+$3,998.01(+126.50%)</Text>
                <Text className="text-[--color-text] text-[14px]">24H</Text>
            </HStack>
            {/* 中间图标 */}
            <HStack className="justify-around w-full gap-2 my-7 ">
                <VStack className="items-center justify-center">
                    <View className="w-[48px] h-[48px] mb-2 items-center justify-center rounded-2xl bg-[--color-background-primary100]">
                        <Icon size={20} className="rotate-90 text-[--color-text]" icon="&#xe614;" />
                    </View>
                    <Text className="text-[--color-text]  text-[12px]">
                        {t('commonall_button_text_send')}
                    </Text>
                </VStack>
                <VStack className="items-center justify-center">
                    <View className="w-[48px] h-[48px] mb-2  items-center justify-center rounded-2xl bg-[--color-background-primary100]">
                        <Icon
                            size={20}
                            className="rotate-[270deg] text-[--color-text]"
                            icon="&#xe614;"
                        />
                    </View>
                    <Text className="text-[--color-text]  text-[12px]">
                        {t('commonall_column_tab_receive')}
                    </Text>
                </VStack>
                <VStack className="items-center justify-center">
                    <View className="w-[48px] h-[48px] mb-2  items-center justify-center rounded-2xl bg-[--color-background-primary100]">
                        <Icon size={20} className="text-[--color-text]" icon="&#xe651;" />
                    </View>
                    <Text className="text-[--color-text]  text-[12px]">
                        {t('commonall_filter_title_history')}
                    </Text>
                </VStack>
                <VStack className="items-center justify-center">
                    <View className="w-[48px] h-[48px] mb-2  items-center justify-center rounded-2xl bg-[--color-background-primary100]">
                        <Icon size={20} className="text-[--color-text]" icon="&#xe614;" />
                    </View>
                    <Text className="text-[--color-text]  text-[12px]">
                        {t('commonall_modal_btn_more')}
                    </Text>
                </VStack>
            </HStack>
            <View className="flex-1">
                <View className="flex-row items-center justify-between w-full">
                    <View className="flex-row justify-between w-1/2 ">
                        <TouchableOpacity onPress={() => fetchData()}>
                            <Text className="text-[--color-text] text-[18px]">
                                {t('swaptrade_market_tab_tokens')}
                            </Text>
                        </TouchableOpacity>
                        <Text className="text-[--color-text] text-[18px]">STONKS100</Text>
                    </View>
                    <View className="flex-row items-center justify-between w-24 p-4">
                        <Icon size={20} icon="&#xe620;" />
                        <Icon size={20} icon="&#xe61e;" />
                    </View>
                </View>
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
                            source={require('../../assets/images/small-picture.png')}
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
                                            source={require('../../assets/images/avatar.png')}
                                            className="w-8 h-8 rounded-full"
                                        />
                                        <Image
                                            source={require('../../assets/images/small-picture.png')}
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
            </View>
        </SafeAreaView>
    )
}
