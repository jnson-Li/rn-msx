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
import { useEffect, useState, useMemo } from 'react'
import { Input, InputField } from '@/components/ui'
import Icon from '@/components/Icon'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { debounce, throttle, uniqBy } from 'lodash-es'
import TabView from '@/components/TabView'
import StockContractsList from '@/views/market/components/StockContractsList'
// import HKStockContractsList from '@/views/market/components/HKStockContractsList'
import CryptocurrencyList from '@/views/market/components/CryptocurrencyList'
import ContractCollectionList from '@/views/market/components/ContractCollectionList'
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native'

const ContractSearchComponent = ({ navigation, close }) => {
    const { t, i18n } = useTranslation()
    const [searchText, setSearchText] = useState('') // 存储搜索框输入的内容
    const theme = useSelector((state) => state.user.theme)
    const [Stext, setStext] = useState('')
    const [isFocus, setIsFocus] = useState(false)
    const routes = useMemo(() => {
        return [
            {
                title: t('trade_stonks_favorite'),
                component: ContractCollectionList,
                customProps: { close, navigation, Stext },
            },
            {
                title: 'RWA' + t('trade_chart_function_filter_options_futures'),
                component: StockContractsList,
                customProps: { close, navigation, Stext },
            },
            // {
            //     title: t('stonks_hk_stock_contract'),
            //     component: HKStockContractsList,
            //     customProps: { close, navigation },
            // },
            {
                title: t('stonks_cryptocurrency'),
                component: CryptocurrencyList,
                customProps: { close, navigation, Stext },
            },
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
        // fetchResults()
        debouncedSearch()
        return () => {
            debouncedSearch.cancel()
        }
    }, [searchText])

    return (
        <View className="h-full">
            <Input
                className={`mb-4 rounded-3xl h-12 bg-[--color-background-primary100] ${isFocus ? '' : 'border-0'} `}
                variant="outline"
                size="md"
                isDisabled={false}
                isInvalid={false}
                isReadOnly={false}
                onFocus={() => setIsFocus(true)}
                onBlur={() => setIsFocus(false)}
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
            <NavigationContainer
                theme={{
                    colors: {
                        background: jsTheme[theme].bgColor,
                        text: jsTheme[theme].colorText,
                    },
                }}
            >
                <TabView tabs={routes} initialTab={1} />
            </NavigationContainer>
            <View className="w-full h-1/6"></View>
        </View>
    )
}

export default ContractSearchComponent
