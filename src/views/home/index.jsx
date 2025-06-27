import {
    Text,
    View,
    Image,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
} from 'react-native'
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import { HStack, VStack } from '@/components/ui'
import { useSelector, useDispatch } from 'react-redux'
import Icon from '@/components/Icon'
import logo from '@/assets/images/other-logo.png'
import logoDark from '@/assets/images/other-logo-dark.png'
import { Get } from '@/api/request'
import TokenList from '@/components/TokenList'
import TopTabs from '@/components/Toptabs'
import AsyncStorage from '@react-native-async-storage/async-storage'

export default function HomePage() {
    const { t, i18n } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const language = useSelector((state) => state.user.language)
    const [isVisibleChainSelector, setIsVisibleChainSelector] = useState(false)
    const dropdownSelectorOpen = () => {
        setIsVisibleChainSelector(true)
    }
    const dropdownSelectorClose = () => {
        setIsVisibleChainSelector(false)
    }

    useEffect(() => {
        // console.log('HomePage', language)

        fetchData()
        // 获取所有键值对
        // AsyncStorage.getAllKeys().then((keys) => {
        //     AsyncStorage.multiGet(keys).then((stores) => {
        //         console.log('Storage Contents:', stores)
        //     })
        // })
    }, [])

    const fetchData = async () => {
        const res = await Get(`/api/v1/home/index/501/1/1`)
        // console.log('res', res.data)
    }

    return (
        <TouchableWithoutFeedback onPress={() => setIsVisibleChainSelector(false)}>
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
                    <Text className="text-[--color-text] text-[32px] font-semibold">
                        $7,158.661451
                    </Text>
                </HStack>
                <HStack className="w-full gap-2 mt-2">
                    <Text className="text-[#3B8356] text-[14px]">+$3,998.01(+126.50%)</Text>
                    <Text className="text-[--color-text] text-[14px]">24H</Text>
                </HStack>
                {/* 中间图标 */}
                <HStack className="justify-around w-full gap-2 my-7 ">
                    <VStack className="items-center justify-center">
                        <View className="w-[48px] h-[48px] mb-2 items-center justify-center rounded-2xl bg-[--color-background-primary100]">
                            <Icon size={20} className="text-[--color-text]" icon="&#xe611;" />
                        </View>
                        <Text className="text-[--color-text]  text-[12px]">
                            {t('commonall_button_text_send')}
                        </Text>
                    </VStack>
                    <VStack className="items-center justify-center">
                        <View className="w-[48px] h-[48px] mb-2  items-center justify-center rounded-2xl bg-[--color-background-primary100]">
                            <Icon size={20} className="text-[--color-text]" icon="&#xe666;" />
                        </View>
                        <Text className="text-[--color-text]  text-[12px]">
                            {t('commonall_column_tab_receive')}
                        </Text>
                    </VStack>
                    <VStack className="items-center justify-center">
                        <View className="w-[48px] h-[48px] mb-2  items-center justify-center rounded-2xl bg-[--color-background-primary100]">
                            <Icon size={20} className="text-[--color-text]" icon="&#xe668;" />
                        </View>
                        <Text className="text-[--color-text]  text-[12px]">
                            {t('commonall_filter_title_history')}
                        </Text>
                    </VStack>
                    <VStack className="items-center justify-center">
                        <View className="w-[48px] h-[48px] mb-2  items-center justify-center rounded-2xl bg-[--color-background-primary100]">
                            <Icon size={20} className="text-[--color-text]" icon="&#xe667;" />
                        </View>
                        <Text className="text-[--color-text]  text-[12px]">
                            {t('commonall_modal_btn_more')}
                        </Text>
                    </VStack>
                </HStack>
                <View className="relative flex-1">
                    <View className="absolute right-0 top-1">
                        <Icon size={20} icon="&#xe620;" className="text-[--color-text]" />
                    </View>
                    <TopTabs tabs={[t('swaptrade_market_tab_tokens'), t('dela_stonks100')]}>
                        <TokenList
                            isVisibleChainSelector={isVisibleChainSelector}
                            dropdownSelectorOpen={dropdownSelectorOpen}
                            dropdownSelectorClose={dropdownSelectorClose}
                        />
                        <TokenList
                            isVisibleChainSelector={isVisibleChainSelector}
                            dropdownSelectorOpen={dropdownSelectorOpen}
                            dropdownSelectorClose={dropdownSelectorClose}
                        />
                    </TopTabs>
                </View>
            </SafeAreaView>
        </TouchableWithoutFeedback>
    )
}
