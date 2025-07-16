import React, { useEffect, useState } from 'react'

import { Text, View, Button, Pressable, TouchableWithoutFeedback } from 'react-native'
import { useTranslation } from 'react-i18next'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useSelector, useDispatch } from 'react-redux'
import { setTheme, setLanguage } from '@/store/slices/userslices'
import { Input, InputField } from '@/components/ui'
import Icon from '@/components/Icon'
import TopTabs from '@/components/Toptabs'
import TokenList from '@/views/home/components/TokenList'
import { jsTheme } from '@/theme/jstheme'
import Stonks100List from '@/views/home/components/Stonks100List'
import { getTokenList } from '@/api/market'
import { setTokenListStore, setStonkListStore } from '@/store/slices/homeslices'

export default function Main({ navigation }) {
    const dispatch = useDispatch()
    const theme = useSelector((state) => state.user.theme)
    const tokenListStore = useSelector((state) => state.home.tokenList)
    const stonkListStore = useSelector((state) => state.home.stonkList)
    const [tokenList, setTokenList] = useState([])
    const [stonksList, setStonksList] = useState([])
    const { t, i18n } = useTranslation()
    const [isVisibleChainSelector, setIsVisibleChainSelector] = useState(false)
    const [isVisibleTimeSelector, setIsVisibleTimeSelector] = useState(false)

    useEffect(() => {
        if (tokenListStore == []) {
            fetchData()
        } else {
            setTokenList(tokenListStore)
        }
        if (stonkListStore == []) {
            queryUsStocksList()
        } else {
            setStonksList(stonkListStore)
        }
    }, [])
    const dropdownSelectorOpen = () => {
        setIsVisibleChainSelector(true)
    }
    const dropdownSelectorClose = () => {
        setIsVisibleChainSelector(false)
    }
    const timeSelectorOpen = () => {
        setIsVisibleTimeSelector(true)
    }
    const timeSelectorClose = () => {
        setIsVisibleTimeSelector(false)
    }
    const fetchData = async () => {
        const result = await getMarketList()
        // console.log('result', result.data)
        setTokenList(result)
        dispatch(setTokenListStore(result))
    }
    const queryUsStocksList = async (data) => {
        // let url = `/api/stockhome/home/${data.page}/${data.pageSize}${objToUrl(params)}`
        let res = await Get(`/api/v1/stockhome/home/1/10`)
        // console.log('[ res ] >', res.data)
        setStonksList(res.data)
        dispatch(setStonkListStore(res.data))
    }
    const tabs = [
        t('swaptrade_market_item_favorites'),
        t('commonall_enterfield_title_token'),
        t('dela_stonks100'),
    ]
    return (
        <SafeAreaView className="w-full h-full">
            <View className="h-full w-full bg-[--bg-color] px-4">
                <Input
                    className="border-0 mb-4 rounded-3xl bg-[--color-background-primary100]"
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
                        placeholder={t(
                            'swaptrade_modal_select_crypto_input_placeholder_search_name_or_address',
                        )}
                    />
                </Input>
                <TopTabs tabs={tabs}>
                    <TokenList
                        data={tokenList}
                        isVisibleChainSelector={isVisibleChainSelector}
                        dropdownSelectorOpen={dropdownSelectorOpen}
                        dropdownSelectorClose={dropdownSelectorClose}
                        isVisibleTimeSelector={isVisibleTimeSelector}
                        timeSelectorOpen={timeSelectorOpen}
                        timeSelectorClose={timeSelectorClose}
                    />
                    <TokenList
                        data={tokenList}
                        isVisibleChainSelector={isVisibleChainSelector}
                        dropdownSelectorOpen={dropdownSelectorOpen}
                        dropdownSelectorClose={dropdownSelectorClose}
                        isVisibleTimeSelector={isVisibleTimeSelector}
                        timeSelectorOpen={timeSelectorOpen}
                        timeSelectorClose={timeSelectorClose}
                    />
                    <Stonks100List data={stonksList} />
                </TopTabs>
            </View>
            {(isVisibleChainSelector || isVisibleTimeSelector) && (
                <TouchableWithoutFeedback
                    onPress={() => {
                        setIsVisibleChainSelector(false)
                        timeSelectorClose()
                        console.log(1111)
                    }}
                >
                    <View className="absolute top-0 bottom-0 left-0 right-0 z-[1]" />
                </TouchableWithoutFeedback>
            )}
        </SafeAreaView>
    )
}
