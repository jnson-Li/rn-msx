import { Text, View, Image, FlatList, TouchableOpacity } from 'react-native'
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { getMarketList } from '@/api/market'
import { useEffect, useState } from 'react'
import { ENV } from '../../utils/constants'
import { useSelector, useDispatch } from 'react-redux'
import Icon from '../../components/icon'
import { useTheme } from '@/hooks/useTheme.js'
import logo from '@/assets/images/other-logo.png'
import logoDark from '@/assets/images/other-logo-dark.png'
import { Get } from '@/api/request'

export default function HomePage() {
    const { t, i18n } = useTranslation()
    const insets = useSafeAreaInsets()
    const { theme, toggleTheme } = useTheme()
    const [data, setData] = useState([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])

    useEffect(() => {
        fetchData()
    }, [])

    const fetchData = async () => {
        const res = await Get(`/api/v1/home/index/501/1/1`)
        console.log('res', res.data)
    }

    return (
        <SafeAreaView className="h-full w-full bg-[--bg-color] text-[--color-text]">
            <View className="flex-row items-center justify-between h-12 px-4">
                <Image
                    source={theme == 'light' ? logo : logoDark}
                    className="w-44"
                    resizeMode="contain"
                />
                <Icon size={20} color="--color-text" icon="&#xe625;" />
            </View>
            <View className="flex-1">
                <View className="flex-row items-center justify-between w-full">
                    <View className="flex-row justify-between w-40 px-4">
                        <TouchableOpacity onPress={() => fetchData()}>
                            <Text className="text-[--color-text] text-[18px]">
                                {t('swaptrade_top_tab_market')}
                            </Text>
                        </TouchableOpacity>
                        <Text className="text-[--color-text] text-[18px]">
                            {t('swaptrade_market_tab_collection')}
                        </Text>
                    </View>
                    <View className="flex-row items-center justify-between w-24 p-4">
                        <Icon size={20} icon="&#xe620;" />
                        <Icon size={20} icon="&#xe61e;" />
                    </View>
                </View>
                <View className="flex-row items-center justify-between w-full px-4">
                    <View className="flex-row items-center justify-between w-44">
                        <View className="flex flex-row items-center h-6 gap-1 ">
                            <Text className="text-[12px] text-[--color-text-weak]">
                                {t('swaptrade_charts_tab_24h')}
                            </Text>
                            <Icon
                                className="leading-7"
                                size={14}
                                color="--color-text-weak"
                                icon="&#xe640;"
                            />
                        </View>
                        <Text className="h-4 border-r border-[--color-text-weak]"></Text>
                        <View className="flex flex-row items-center h-6 gap-1">
                            <Icon
                                className="leading-7"
                                size={14}
                                color="--color-text-weak"
                                icon="&#xe619;"
                            />
                            <Text className="text-[12px] text-[--color-text-weak]">
                                {t('swaptrade_market_segmentedctl_trending')}
                            </Text>
                            <Icon
                                className="leading-7"
                                size={14}
                                color="--color-text-weak"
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
                            className="leading-7"
                            size={14}
                            color="--color-text-weak"
                            icon="&#xe62a;"
                        />
                    </View>
                </View>
                <View className="flex-row w-full p-4">
                    <View className="flex-row items-center justify-between flex-1">
                        <Text className="text-[--color-text-subtle] text-[12px]">
                            {t('swaptrade_market_item_name')}
                        </Text>
                        <Text className="text-[--color-text-subtle] text-[12px]">
                            {t('commonall_enterfield_title_price')}
                        </Text>
                    </View>
                    <View className="flex-row justify-end w-32 ">
                        <Text className="text-[--color-text-subtle] text-[12px]">
                            {t('ok_component_okline_common_change')}
                        </Text>
                    </View>
                </View>
                <FlatList
                    data={data}
                    renderItem={({ item, index }) => (
                        <View className="flex flex-row items-center justify-between p-4">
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
                                            <Icon icon="&#xe624;" color="--color-text-subtle" />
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
