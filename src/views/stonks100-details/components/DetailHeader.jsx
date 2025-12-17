import { View, Text, TouchableOpacity, ScrollView, Dimensions } from 'react-native'
import { useState, useCallback, useEffect, useContext, useMemo } from 'react'
import { HStack, VStack } from '@/components/ui'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/useToast.jsx'

import FavoriteIcon from '@/assets/icon/FavoriteIcon'
import { useIsFocused } from '@react-navigation/native'
import { useRequireLogin } from '@/hooks/useRequireLogin'

import SkeletonLoading from 'expo-skeleton-loading'
import { formatNumber, addressAbbreviationOther, truncateDecimals } from '@/utils/utils.js'
import {
    favoriteAdd,
    favoriteDelete,
    favoriteCheck,
    queryUsStocksDetail,
    queryUsStocksList,
} from '@/api/us-trade.js'
import { emitter } from '@/utils/bus'
import { useSelector, useDispatch } from 'react-redux'
import { useWebSocket } from '@/hooks/useWebSocket'

const wait = (timeout) => {
    return new Promise((resolve) => {
        setTimeout(resolve, timeout)
    })
}
const DetailHeader = ({ currentUS }) => {
    const { t, i18n } = useTranslation()
    const [goodsRWA, setGoodsRWA] = useState({})
    const isFocused = useIsFocused()
    const { period, theme, isLoggedIn } = useSelector((state) => state.user)
    const { requireLogin } = useRequireLogin()

    const dispatch = useDispatch()
    const toast = useToast()

    const [isLoading, setIsLoading] = useState(false)
    // const [currentUS, setCurrentUS] = useState({})
    // const [refreshing, setRefreshing] = useState(false)
    const [isFavorite, setIsFavorite] = useState(currentUS?.is_favorite || false)

    const { isConnected, messages, connect, send, resetReconnectAttempts, error } = useWebSocket({
        onMessage: (message) => {
            // console.log('Received:', message)
            setGoodsRWA(message)
            emitter.emit('kline', message)
        },
        onError: (error) => {
            console.error('WebSocket error:', error)
        },
        autoReconnect: true,
        reconnectInterval: 10000,
    })
    // console.log('[ 收到messages ] >', isConnected, currentUS?.price, goodsRWA)
    // console.log('[ detailInfo ] >', detailInfo, currentUS)
    // const onRefresh = useCallback(() => {
    //     setRefreshing(true)
    //     wait(2000).then(async () => {
    //         await fetchData()
    //         setRefreshing(false)
    //     })
    // }, [detailInfo?.symbol])
    const handleSendSubscribe = () => {
        if (isConnected && currentUS?.symbol) {
            console.log('[ 开始订阅 ] >', 'subscribe', currentUS.symbol, period)
            send({
                action: 'subscribe',
                symbol: `${
                    (currentUS?.symbol || '').includes('.HK')
                        ? 2
                        : (currentUS?.symbol || '').includes('USDT')
                          ? 3
                          : 1
                }_${currentUS.symbol}_${period == 'time' ? '1m' : period}`,
                marklist: [],
            })
        }
    }
    const handleSendUnsubscribe = () => {
        if (isConnected && currentUS?.symbol) {
            console.log('[ 取消订阅 ] >', 'unsubscribe', currentUS.symbol, period)
            send({
                action: 'unsubscribe',
                symbol: `${
                    (currentUS?.symbol || '').includes('.HK')
                        ? 2
                        : (currentUS?.symbol || '').includes('USDT')
                          ? 3
                          : 1
                }_${currentUS.symbol}_${period == 'time' ? '1m' : period}`,
            })
        }
    }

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
        getFavoriteCheck()
        return () => {
            isMounted = false
            if (timerId) {
                clearTimeout(timerId)
            }
            handleSendUnsubscribe()
        }
    }, [currentUS?.symbol, isConnected, isFocused, period])

    // console.log('[ searchValue ] >', searchValue)
    // console.warn('[ index---detailInfo ] >', detailInfo, currentUS?.symbol)

    // console.log('[ usSharesInput ] >', usSharesInput)

    const handleFollow = async () => {
        requireLogin(
            async () => {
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
                        duration: 2000,
                        position: 'top',
                        offset: -20,
                    })
                }
                getFavoriteCheck()
                setIsLoading(false)
            },
            { stack: 'Stonks100Details' },
        )
    }

    const getFavoriteCheck = async () => {
        let params = {
            symbol: currentUS.symbol,
            type: 1,
        }

        const res = await favoriteCheck(params)
        if (res.extra.code == 0) {
            setIsFavorite(res.data.is_favorite)
        }
    }

    return (
        <HStack className="items-center justify-between w-full h-20 px-4">
            <HStack className="items-center w-7/12 gap-1">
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
                                    (i18n.language == 'zh' ? currentUS.name_zh : currentUS.name) +
                                    ' - MSX'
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
                    <SkeletonLoading
                        background={theme === 'light' ? '#d9d9d9' : '#555555'}
                        highlight={theme === 'light' ? '#ffffff' : '#666666'}
                    >
                        <VStack className="items-start gap-2">
                            <View className="w-28 h-3 bg-[--color-background-primary100] rounded"></View>
                            <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                        </VStack>
                    </SkeletonLoading>
                )}
            </HStack>
            <VStack className="items-end flex-1 gap-2">
                {currentUS?.price && goodsRWA?.close ? (
                    <Text className="text-[--color-text] font-semibold text-[16px]">
                        {'$' + (goodsRWA?.close || currentUS?.price)}
                    </Text>
                ) : (
                    <SkeletonLoading
                        background={theme === 'light' ? '#d9d9d9' : '#555555'}
                        highlight={theme === 'light' ? '#ffffff' : '#666666'}
                    >
                        <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                    </SkeletonLoading>
                )}
                {goodsRWA.change_prec !== undefined &&
                currentUS.todaysChange !== undefined &&
                currentUS.todaysChangePerc !== undefined ? (
                    <Text
                        className={`font-[500] text-right ${
                            currentUS.todaysChange !== undefined && currentUS.todaysChange < 0
                                ? 'text-[--color-text-down]'
                                : 'text-[--color-text-up]'
                        }`}
                    >
                        {goodsRWA.change < 0 || currentUS.todaysChange < 0
                            ? '-$' +
                              formatNumber(Math.abs(goodsRWA.change || currentUS.todaysChange))
                            : '$' +
                              formatNumber(
                                  Math.abs(goodsRWA.change || currentUS.todaysChange),
                              )}{' '}
                        (
                        {truncateDecimals(goodsRWA.change_prec || currentUS.todaysChangePerc, 2) +
                            '%'}
                        )
                    </Text>
                ) : (
                    <SkeletonLoading
                        background={theme === 'light' ? '#d9d9d9' : '#555555'}
                        highlight={theme === 'light' ? '#ffffff' : '#666666'}
                    >
                        <View className="w-24 h-4 bg-[--color-background-primary100] rounded"></View>
                    </SkeletonLoading>
                )}
            </VStack>
        </HStack>
    )
}

export default DetailHeader
