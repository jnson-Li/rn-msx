import React, { useEffect, useState, useMemo } from 'react'

import { Text, View, Button, Pressable, TouchableWithoutFeedback } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSelector, useDispatch } from 'react-redux'
import { Input, InputField } from '@/components/ui'
import Icon from '@/components/Icon'
import FavoriteList from '@/views/home/components/FavoriteList'
import { jsTheme } from '@/theme/jstheme'
import Stonks100List from '@/views/home/components/Stonks100List'
import TabView from '@/components/TabView'
import DividendDistribution from './components/DividendDistribution'
import StockContractsList from '@/views/home/components/StockContractsList'
import HKStockContractsList from './components/HKStockContractsList'
import CryptocurrencyList from './components/CryptocurrencyList'
import ContractCollectionList from './components/ContractCollectionList'
import { useIsFocused } from '@react-navigation/native'
import { debounce } from 'lodash-es'

export default function Main({ navigation }) {
    const dispatch = useDispatch()
    const theme = useSelector((state) => state.user.theme)
    const { t, i18n } = useTranslation()
    const isFocused = useIsFocused()
    const [searchText, setSearchText] = useState('') // 存储搜索框输入的内容
    const [Stext, setStext] = useState('')
    const routes = useMemo(() => {
        return [
            {
                title: t('dela_stonks100'),
                component: Stonks100List,
                customProps: { categoryPosition: 'bottom start', Stext },
            },
            {
                title: 'RWA ' + t('trade_chart_function_filter_options_futures'),
                component: StockContractsList,
                customProps: { navigation, Stext },
            },
            {
                title: t('stonks_cryptocurrency'),
                component: CryptocurrencyList,
                customProps: { navigation, Stext },
            },
            {
                title: 'RWA ' + t('swaptrade_market_item_favorites'),
                component: FavoriteList,
                customProps: { navigation, Stext },
            },
            {
                title: t('tab_bar_text_contract') + t('trade_stonks_favorite'),
                component: ContractCollectionList,
                customProps: { navigation, Stext },
            },
            {
                title: t('stonks_dividend'),
                component: DividendDistribution,
            },

            // {
            //     title: t('stonks_hk_stock_contract'),
            //     component: HKStockContractsList,
            // },
        ]
    }, [Stext, t, i18n.language])
    const debouncedSearch = useMemo(
        (text) =>
            debounce(() => {
                console.log('实际搜索:', searchText)
                setStext(searchText)
            }, 1000),
        [searchText],
    )
    useEffect(() => {
        debouncedSearch()
        return () => {
            debouncedSearch.cancel()
        }
    }, [searchText])
    console.log('[ RWA列表搜索列表] >', Stext)

    return (
        <View className="h-full w-full bg-[--bg-color] px-4">
            <Input
                className="border-0 my-4 rounded-3xl bg-[--color-background-primary100]"
                variant="outline"
                size="md"
                isDisabled={false}
                isInvalid={false}
                isReadOnly={false}
            >
                <Icon size={20} className="ml-4 text-[--color-text]" icon="&#xe620;" />
                <InputField
                    className="text-[--color-text]"
                    placeholderTextColor={
                        theme == 'dark'
                            ? jsTheme.dark.colorTextSubtle
                            : jsTheme.light.colorTextSubtle
                    }
                    placeholder={t('stonks_search_name_or_code')}
                    value={searchText}
                    onChangeText={(text) => setSearchText(text)}
                />
            </Input>

            <TabView tabs={routes} />
        </View>
    )
}
