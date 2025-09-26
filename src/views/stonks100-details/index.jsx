import { View, Text, TouchableOpacity, ScrollView, Dimensions } from 'react-native'
import { useState, useCallback, useEffect, useContext, useMemo } from 'react'
import { HStack, VStack } from '@/components/ui'
import Icon from '@/components/Icon'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/useToast.jsx'

import FavoriteIcon from '@/assets/icon/FavoriteIcon'
import { useIsFocused } from '@react-navigation/native'

import TabView from '@/components/TabView'
import SkeletonLoading from 'expo-skeleton-loading'
import { formatNumber, addressAbbreviationOther, truncateDecimals } from '@/utils/utils.js'
import { favoriteAdd, favoriteDelete, favoriteCheck, queryUsStocksDetail } from '@/api/us-trade.js'
import { setStonkFavoriteChangeStore } from '@/store/slices/homeslices'
import Transaction from '@/views/stonks100-details/components/Transaction'
import { useSelector, useDispatch } from 'react-redux'
import CurrentEntrustment from '@/views/stonks100-details/components/CurrentEntrustment'
import OrderHistory from '@/views/stonks100-details/components/OrderHistory'
import CurrentHoldings from '@/views/stonks100-details/components/CurrentHoldings'
import RenderSummaryContent from './components/RenderSummaryContent'
import { useWebSocket } from '@/hooks/useWebSocket'
import TradingView from '@/views/tradingview'
const { width } = Dimensions.get('window')

const wait = (timeout) => {
    return new Promise((resolve) => {
        setTimeout(resolve, timeout)
    })
}
const Stonks100Details = ({ route }) => {
    const detailInfo = route?.params
    const { t, i18n } = useTranslation()
    const { stonkList, stonkFavoriteChange } = useSelector((state) => state.home)
    const isFocused = useIsFocused()

    const dispatch = useDispatch()
    const toast = useToast()

    const [isLoading, setIsLoading] = useState(false)
    const [currentUS, setCurrentUS] = useState({})
    const [refreshing, setRefreshing] = useState(false)
    const [isFavorite, setIsFavorite] = useState(currentUS?.is_favorite || false)
    const [latestTradeInfo, setLatestTradeInfo] = useState({})
    const { isConnected, messages, connect, send, resetReconnectAttempts, error } = useWebSocket({
        onMessage: (message) => {
            // console.log('Received:', message)
            setLatestTradeInfo(message)
        },
        onError: (error) => {
            console.error('WebSocket error:', error)
        },
        autoReconnect: true,
        reconnectInterval: 10000,
    })
    // console.log(
    //     '[ 收到messages ] >',
    //     isConnected,
    //     currentUS?.price,
    //     latestTradeInfo?.close,
    //     latestTradeInfo,
    // )
    // console.log('[ detailInfo ] >', currentUS)
    const onRefresh = useCallback(() => {
        setRefreshing(true)
        wait(2000).then(async () => {
            await fetchData()
            setRefreshing(false)
        })
    }, [detailInfo?.symbol])
    const handleSendSubscribe = () => {
        if (isConnected && currentUS?.symbol) {
            console.log('[ 开始订阅 ] >', 'subscribe', currentUS.symbol)
            send({
                action: 'subscribe',
                symbol: `${
                    (currentUS?.symbol || '').includes('.HK')
                        ? 2
                        : (currentUS?.symbol || '').includes('USDT')
                          ? 3
                          : 1
                }_${currentUS.symbol}_15m`,
                marklist: [],
            })
        }
    }
    const handleSendUnsubscribe = () => {
        if (isConnected && currentUS?.symbol) {
            console.log('[ 取消订阅 ] >', 'unsubscribe', currentUS.symbol)
            send({
                action: 'unsubscribe',
                symbol: `${
                    (currentUS?.symbol || '').includes('.HK')
                        ? 2
                        : (currentUS?.symbol || '').includes('USDT')
                          ? 3
                          : 1
                }_${currentUS.symbol}_15m`,
            })
        }
    }

    const getStockDetail = async () => {
        try {
            const res = await queryUsStocksDetail(detailInfo.symbol, { lang: i18n.language })
            if (res.extra.code == 0) {
                console.log('[ res.data个股详情 ] >', res.data)
                setCurrentUS(res.data)
                return true
            }
            return false
        } catch (error) {
            console.error('Error fetching stock details:', error)
            return false
        } finally {
        }
    }

    const getStock = async () => {
        queryUsStocksList({
            page: 1,
            pageSize: 2,
        }).then((res) => {
            if (res.data.data) {
                setCurrentUS(res.data.data[0])
            } else {
                setCurrentUS({ symbol: 'AAPL' })
            }
        })
    }
    const fetchData = async () => {
        if (detailInfo && typeof detailInfo === 'object') {
            if (Object.keys(detailInfo)?.length > 1) {
                setCurrentUS(detailInfo)
                return
            } else if (Object.keys(detailInfo)?.length == 1) {
                const res = await getStockDetail()
                if (res) return
            }
        }
        if (stonkList[0]) {
            setCurrentUS(stonkList[0])
            return
        }
        await getStock()
    }

    useEffect(() => {
        fetchData()
    }, [detailInfo?.symbol])

    // useEffect(() => {
    //     handleSendSubscribe()
    //     return () => {
    //         handleSendUnsubscribe()
    //     }
    // }, [currentUS?.symbol, isConnected])

    useEffect(() => {
        if (!isConnected) {
            resetReconnectAttempts()
            connect()
        }
        let isMounted = true
        let timerId = null

        if (isMounted && isFocused) {
            timerId = setTimeout(() => {
                handleSendSubscribe()
            }, 500)
        }

        return () => {
            isMounted = false
            if (timerId) {
                clearTimeout(timerId)
            }
            handleSendUnsubscribe()
        }
    }, [currentUS?.symbol, isConnected, isFocused])

    // console.log('[ searchValue ] >', searchValue)
    // console.warn('[ index---detailInfo ] >', detailInfo, currentUS?.symbol)

    // console.log('[ usSharesInput ] >', usSharesInput)

    const routes = useMemo(() => {
        return [
            {
                title: t('commonall_enterfield_btn_trade'),
                component: Transaction,
                customProps: { detailInfo: currentUS },
            },
            {
                title: t('commonall_resultpage_title_details'),
                component: StonksKLineDetails,
                customProps: { symbol: currentUS?.symbol },
            },
            {
                title: t('stonks_my_token'),
                component: CurrentHoldings,
            },
            {
                title: t('ok_component_okline_trade_settings_show_order_line'),
                component: CurrentEntrustment,
            },
            {
                title: t('stonks_trade_history_orders'),
                component: OrderHistory,
            },
            {
                title: t('stonks_summary'),
                component: RenderSummaryContent,
                customProps: {
                    symbol: currentUS?.symbol, // 安全访问
                },
            },
        ]
    }, [
        currentUS?.symbol,
        t, // t 函数变化时更新
        i18n.language,
    ])

    const handleFollow = async () => {
        if (isLoading) return
        setIsLoading(true)
        if (isFavorite && currentUS.symbol) {
            setIsFavorite(false)

            const params = {
                symbol: currentUS.symbol,
                type: 1,
            }
            const res = await favoriteDelete(params)
            toast.show({
                message: t('trade_tutorials_tooltips_remove_from_favorites'),
                type: 'success',
                duration: 2000,
                position: 'top',
                offset: -20,
            })
        } else {
            setIsFavorite(true)

            const params = {
                symbol: currentUS.symbol,
                type: 1,
            }
            await favoriteAdd(params)
            toast.show({
                message: t('stonks_add_to_favorites'),
                type: 'success',
                duration: 2000,
                position: 'top',
                offset: -20,
            })
        }
        getFavoriteCheck()
        setIsLoading(false)
    }

    const getFavoriteCheck = async () => {
        let params = {
            symbol: currentUS.symbol,
            type: 1,
        }

        const res = await favoriteCheck(params)
        if (res.extra.code == 0) {
            setIsFavorite(res.data.is_favorite)
            dispatch(setStonkFavoriteChangeStore(stonkFavoriteChange + 1))
        }
    }

    return (
        <View style={{ flex: 1 }} className="bg-[--bg-color]">
            <HStack className="items-center justify-between w-full px-4 mb-4">
                <HStack className="items-center justify-between gap-1">
                    <TouchableOpacity
                        onPress={() => handleFollow()}
                        className="flex-row items-center justify-center rounded-[4] p-1 border border-[--color-text-subtle-weak] border-solid"
                    >
                        <FavoriteIcon
                            borderColor={isFavorite ? '#FEAE2B' : '#afafaf'}
                            fillColor={isFavorite ? '#FEAE2B' : '#fff'}
                        />
                    </TouchableOpacity>
                    {currentUS.name && currentUS.symbol ? (
                        <VStack className="items-start gap-2">
                            <View className="flex-row items-center">
                                <Text className="px-2 text-[--color-text-subtle] w-60">
                                    {`${
                                        (i18n.language == 'zh'
                                            ? currentUS.name_zh
                                            : currentUS.name) + ' - MyStonks'
                                    }`}
                                </Text>
                            </View>
                            <View className="flex-row items-center">
                                <Text className="text-[20px] font-bold text-[--color-text] px-2">
                                    {`${currentUS.symbol + '.M'}`}
                                </Text>
                            </View>
                        </VStack>
                    ) : (
                        <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                            <VStack className="items-start gap-2">
                                <View className="w-28 h-3 bg-[--color-background-primary100] rounded"></View>
                                <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                            </VStack>
                        </SkeletonLoading>
                    )}
                </HStack>
                <VStack className="items-end flex-1 gap-2">
                    {currentUS?.price && latestTradeInfo?.close ? (
                        <Text className="text-[--color-text] font-semibold text-[16px]">
                            {'$' + (latestTradeInfo?.close || currentUS?.price)}
                        </Text>
                    ) : (
                        <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                            <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                        </SkeletonLoading>
                    )}
                    {latestTradeInfo.change_prec !== undefined &&
                    currentUS.todaysChange !== undefined &&
                    currentUS.todaysChangePerc !== undefined ? (
                        <Text
                            className={`font-[500] text-right ${
                                currentUS.todaysChange !== undefined && currentUS.todaysChange < 0
                                    ? 'text-[--color-text-down]'
                                    : 'text-[--color-text-up]'
                            }`}
                        >
                            {latestTradeInfo.change < 0 || currentUS.todaysChange < 0
                                ? '-$' +
                                  formatNumber(
                                      Math.abs(latestTradeInfo.change || currentUS.todaysChange),
                                  )
                                : '$' +
                                  formatNumber(
                                      Math.abs(latestTradeInfo.change || currentUS.todaysChange),
                                  )}{' '}
                            (
                            {truncateDecimals(
                                latestTradeInfo.change_prec || currentUS.todaysChangePerc,
                                2,
                            ) + '%'}
                            )
                        </Text>
                    ) : (
                        <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                            <View className="w-24 h-4 bg-[--color-background-primary100] rounded"></View>
                        </SkeletonLoading>
                    )}
                </VStack>
            </HStack>
            {isFocused && <TabView tabs={routes} />}
        </View>
    )
}

const StonksKLineDetails = ({ symbol }) => {
    const isFocused = useIsFocused()
    const [latestTradeInfo, setLatestTradeInfo] = useState({})
    const { theme } = useSelector((state) => state.user)

    const { isConnected, messages, connect, send, resetReconnectAttempts, error } = useWebSocket({
        onMessage: (message) => {
            // console.log('Received:', message)
            setLatestTradeInfo(message)
        },
        onError: (error) => {
            console.error('WebSocket error:', error)
        },
        autoReconnect: true,
        reconnectInterval: 10000,
    })
    const handleSendSubscribe = () => {
        if (isConnected && symbol) {
            console.log('[ K线开始订阅 ] >', 'subscribe', symbol)
            send({
                action: 'subscribe',
                symbol: `${
                    (symbol || '').includes('.HK') ? 2 : (symbol || '').includes('USDT') ? 3 : 1
                }_${symbol}_15m`,
                marklist: [],
            })
        }
    }
    const handleSendUnsubscribe = () => {
        if (isConnected && symbol) {
            console.log('[ K线取消订阅 ] >', 'unsubscribe', symbol)
            send({
                action: 'unsubscribe',
                symbol: `${
                    (symbol || '').includes('.HK') ? 2 : (symbol || '').includes('USDT') ? 3 : 1
                }_${symbol}_15m`,
            })
        }
    }

    useEffect(() => {
        if (!isConnected) {
            resetReconnectAttempts()
            connect()
        }
        let isMounted = true

        if (isMounted && isFocused) {
            handleSendSubscribe()
        }

        return () => {
            isMounted = false
            handleSendUnsubscribe()
        }
    }, [symbol, isConnected, isFocused])

    return (
        <View style={{ width: width, height: '100%' }} className="bg-[--bg-color]">
            <TradingView
                symbol={{ symbol: symbol }}
                theme={theme}
                wsData={latestTradeInfo}
                style={{ flex: 1 }}
                isRWA={true}
            />
        </View>
    )
}

export default Stonks100Details
