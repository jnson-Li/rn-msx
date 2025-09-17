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
import { useEffect, useState, useMemo } from 'react'
import { HStack, VStack, Spinner } from '@/components/ui'
import { Input, InputField } from '@/components/ui'
import Icon from '@/components/Icon'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { formatNumber, addressAbbreviationOther } from '@/utils/utils.js'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
const ITEM_HEIGHT = 80
const envImg = process.env.EXPO_PUBLIC_APP_VARIANT
import { queryUsStocksList } from '@/api/us-trade'
import { debounce, throttle, uniqBy } from 'lodash-es'
import TabView from '@/components/TabView'
import StockContractsList from '@/views/market/components/StockContractsList'
import HKStockContractsList from '@/views/market/components/HKStockContractsList'
import CryptocurrencyList from '@/views/market/components/CryptocurrencyList'
import ContractCollectionList from '@/views/market/components/ContractCollectionList'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native'

const ContractSearchComponent = ({ navigation, close }) => {
    const { t, i18n } = useTranslation()
    const [searchText, setSearchText] = useState('') // 存储搜索框输入的内容
    const { stonkList } = useSelector((state) => state.home)
    const [loadMoreLoading, setLoadMoreLoading] = useState(false)
    const [refreshing, setRefreshing] = useState(false)
    const [data, setData] = useState(stonkList)
    const theme = useSelector((state) => state.user.theme)
    const [page, setPage] = useState(1)
    const [isFocus, setIsFocus] = useState(false)
    const [firstLoading, setFirstLoading] = useState(true)
    const routes = [
        {
            title: t('trade_stonks_favorite'),
            component: ContractCollectionList,
            customProps: { close },
        },
        {
            title: 'RWA' + t('trade_chart_function_filter_options_futures'),
            component: StockContractsList,
            customProps: { close },
        },
        {
            title: t('stonks_hk_stock_contract'),
            component: HKStockContractsList,
            customProps: { close },
        },
        {
            title: t('stonks_cryptocurrency'),
            component: CryptocurrencyList,
            customProps: { close },
        },
    ]
    const debouncedSearch = useMemo(
        () =>
            debounce((text) => {
                console.log('实际搜索:', searchText)
                if (!firstLoading) {
                    if (firstLoading) return
                    setRefreshing(true)
                }

                fetchResults(text, false)
            }, 1000),
        [searchText], // 空依赖确保只创建一次
    )

    const loadMoreThrottled = useMemo(
        () =>
            throttle(
                () => {
                    if (loadMoreLoading || page <= 1 || data.length < 20) return
                    setLoadMoreLoading(true)
                    fetchResults('', true)
                },
                3000,
                { leading: true },
            ),
        [loadMoreLoading, page],
    )

    const handleTextChange = (text, isMore) => {
        setSearchText(text)
        // debouncedSearch(text)
    }

    const fetchResults = (text, isMore) => {
        console.log('[ 更多 ] >', isMore)
        const newPage = !isMore ? 1 : page
        queryUsStocksList({
            page: newPage,
            pageSize: 20,
            search: searchText || '',
        })
            .then((res) => {
                console.log('[ Stonks100搜索List数据 ] >', res.data.total)

                if (res.data.data.length && res.data.data.length > 0) {
                    if (newPage > 1) {
                        const newData = [...data, ...res.data.data]
                        const uniqueData = uniqBy(newData, 'symbol')
                        setData(uniqueData)
                    } else {
                        setData(res.data.data)
                    }
                    // console.log('[ newDatasetStonk100ListStore ] >', newData)
                } else {
                    setData([])
                }
                if (res.data.total >= 20) {
                    setPage((pre) => {
                        if (!isMore) {
                            return 2
                        } else {
                            return pre + 1
                        }
                    })
                } else {
                    setPage(1)
                }
            })
            .catch((err) => {
                console.error('Stonks100搜索List', err)
            })
            .finally(() => {
                setRefreshing(false)
                setLoadMoreLoading(false)
                setFirstLoading(false)
            })
    }

    useEffect(() => {
        // fetchResults()
        debouncedSearch()
        return () => {
            debouncedSearch.cancel()
            loadMoreThrottled.cancel()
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
                    className="text-[--color-text-subtle]"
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
                <TabView tabs={routes} />
            </NavigationContainer>
            <View className="w-full h-1/6"></View>
        </View>
    )
}

export default ContractSearchComponent
