import React, { useEffect, useState } from 'react'

import { Text, View, Button, Pressable, TouchableWithoutFeedback } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSelector, useDispatch } from 'react-redux'
import { setTheme, setLanguage } from '@/store/slices/userslices'
import { Input, InputField } from '@/components/ui'
import Icon from '@/components/Icon'
import TokenList from '@/views/home/components/TokenList'
import FavoriteList from '@/views/home/components/FavoriteList'
import { jsTheme } from '@/theme/jstheme'
import Stonks100List from '@/views/home/components/Stonks100List'
import TabView from '@/components/TabView'
import DividendDistribution from './components/DividendDistribution'
import StockContractsList from './components/StockContractsList'

export default function Main({ navigation }) {
    const dispatch = useDispatch()
    const theme = useSelector((state) => state.user.theme)
    const tokenListStore = useSelector((state) => state.home.tokenList)
    const stonkListStore = useSelector((state) => state.home.stonkList)

    const { t, i18n } = useTranslation()

    const tabs = [
        t('swaptrade_market_item_favorites'),
        t('commonall_enterfield_title_token'),
        t('dela_stonks100'),
    ]
    const routes = [
        { title: t('swaptrade_market_item_favorites'), component: FavoriteList },
        // { title: t('commonall_enterfield_title_token'), component: TokenList },
        {
            title: t('dela_stonks100'),
            component: Stonks100List,
            customProps: { categoryPosition: 'bottom start' },
        },
        {
            title: '分红日历',
            component: DividendDistribution,
        },
        {
            title: 'RWA合约',
            component: StockContractsList,
        },
    ]
    return (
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

            <TabView tabs={routes} />
            {/* <TokenList />
                <TokenList />
                <Stonks100List classPosition="bottom start" /> */}
            {/* </TabViewTest> */}
        </View>
    )
}
