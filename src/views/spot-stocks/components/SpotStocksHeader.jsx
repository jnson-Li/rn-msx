import { View, Text, TouchableOpacity, ScrollView, Platform } from 'react-native'
import { useState, useCallback, useEffect, useContext, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useIsFocused } from '@react-navigation/native'
import { useToast } from '@/hooks/useToast.jsx'

import FavoriteIcon from '@/assets/icon/FavoriteIcon'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import Icon from '@/components/Icon'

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
import SkeletonLoading from 'expo-skeleton-loading'
import { formatNumber, addressAbbreviationOther, truncateDecimals } from '@/utils/utils.js'
import { useNavigation } from '@react-navigation/core'

import { VStack, HStack } from '@/components/ui'
import { jsTheme } from '@/theme/jstheme'

const wait = (timeout) => {
    return new Promise((resolve) => {
        setTimeout(resolve, timeout)
    })
}
const SpotStocksHeader = ({ currentUS }) => {
    const { t, i18n } = useTranslation()
    const [goodsRWA, setGoodsRWA] = useState({})
    const isFocused = useIsFocused()
    const { period, theme, isLoggedIn, language } = useSelector((state) => state.user)
    const { requireLogin } = useRequireLogin()
    const navigation = useNavigation()

    const dispatch = useDispatch()
    const toast = useToast()

    const [isLoading, setIsLoading] = useState(false)
    // const [currentUS, setCurrentUS] = useState({})
    // const [refreshing, setRefreshing] = useState(false)
    const [isFavorite, setIsFavorite] = useState(currentUS?.is_favorite || false)

    const { isConnected, messages, connect, send, resetReconnectAttempts, error } = useWebSocket({
        onMessage: (message) => {
            setGoodsRWA(message)
            // emitter.emit('kline', message)
        },
        onError: (error) => {
            console.error('WebSocket error:', error)
        },
        autoReconnect: true,
        reconnectInterval: 10000,
    })
    // const onRefresh = useCallback(() => {
    //     setRefreshing(true)
    //     wait(2000).then(async () => {
    //         await fetchData()
    //         setRefreshing(false)
    //     })
    // }, [detailInfo?.symbol])
    const handleSendSubscribe = () => {
        if (isConnected && currentUS?.symbol) {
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
            }, 100)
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

    const handleFollow = async () => {
        requireLogin(
            async () => {
                setIsLoading(true)
                const previousFavorite = isFavorite
                try {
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
                } catch (error) {
                    setIsFavorite(previousFavorite)
                    toast.show({
                        message: error?.message || t('commonall_error_toast'),
                        type: 'error',
                    })
                } finally {
                    setIsLoading(false)
                }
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
        <VStack className="pt-[12px] w-full px-[16px] ">
            <View className="flex-row items-center justify-between w-full ">
                {currentUS.name && currentUS.symbol ? (
                    <TouchableOpacity className="flex-row  items-center gap-[4px]">
                        <Text
                            className="text-[20px] font-semibold text-[--color-text]"
                            style={{
                                marginTop: Platform.OS == 'android' && language.id == 'zh' ? -4 : 0,
                            }}
                        >
                            {`${
                                (i18n.language == 'zh' ? currentUS.name_zh : currentUS.name) + '.d'
                            }`}
                        </Text>

                        <Icon size={16} color="--color-text" icon="&#xe638;" />
                    </TouchableOpacity>
                ) : (
                    <SkeletonLoading
                        background={theme === 'light' ? '#d9d9d9' : '#555555'}
                        highlight={theme === 'light' ? '#ffffff' : '#666666'}
                    >
                        <View className="w-28 h-5 bg-[--color-background-primary100] rounded"></View>
                    </SkeletonLoading>
                )}
                <View className="flex-row items-center gap-[16px]">
                    <TouchableOpacity
                        onPress={() => handleFollow()}
                        className="flex-row items-center justify-center rounded-[4] p-1 "
                    >
                        <FavoriteIcon
                            borderColor={isFavorite ? '#FEAE2B' : jsTheme[theme].colorText}
                            fillColor={isFavorite ? '#FEAE2B' : '#fff'}
                            size={22}
                        />
                    </TouchableOpacity>

                    <TouchableOpacity>
                        <Icon size={22} color="--color-text" icon="&#xe670;" />
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => {
                            navigation.navigate('StocksDetails', { currentUS })
                        }}
                    >
                        <Text className="iconfont text-[--color-text] text-[22px]">&#xe671;</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <HStack className="items-center h-6 gap-2">
                {currentUS?.price && goodsRWA?.close ? (
                    <Text className="text-[--color-text]  text-[12px]">
                        {'$' + (goodsRWA?.close || currentUS?.price)}
                    </Text>
                ) : (
                    <SkeletonLoading
                        background={theme === 'light' ? '#d9d9d9' : '#555555'}
                        highlight={theme === 'light' ? '#ffffff' : '#666666'}
                    >
                        <View className="w-14 h-4 bg-[--color-background-primary100] rounded"></View>
                    </SkeletonLoading>
                )}
                {goodsRWA.change_prec !== undefined &&
                currentUS.todaysChange !== undefined &&
                currentUS.todaysChangePerc !== undefined ? (
                    <Text
                        className={`text-right text-[12px] ${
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
                        <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                    </SkeletonLoading>
                )}
            </HStack>
        </VStack>
    )
}

export default SpotStocksHeader
