import { View, Text, StyleSheet } from 'react-native'
import { useState, useEffect } from 'react'
import { HStack, VStack } from '@/components/ui'
import { useTranslation } from 'react-i18next'
import { useIsFocused } from '@react-navigation/native'
import SkeletonLoading from 'expo-skeleton-loading'
import { formatNumber, truncateDecimals } from '@/utils/utils.js'
import { emitter } from '@/utils/bus'
import { useSelector } from 'react-redux'
import { useWebSocket } from '@/hooks/useWebSocket'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)
const hasValue = (value) => value !== undefined && value !== null && value !== ''

const DetailHeader = ({ currentUS }) => {
    const { i18n } = useTranslation()
    const [goodsRWA, setGoodsRWA] = useState({})
    const isFocused = useIsFocused()
    const { period, theme } = useSelector((state) => state.user)

    const { isConnected, connect, send, resetReconnectAttempts } = useWebSocket({
        onMessage: (message) => {
            const hasQuoteFields =
                hasValue(message?.close) ||
                hasValue(message?.change) ||
                hasValue(message?.change_prec)

            if (hasQuoteFields) {
                setGoodsRWA((prev) => ({
                    ...prev,
                    ...message,
                }))
            }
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
        return () => {
            isMounted = false
            if (timerId) {
                clearTimeout(timerId)
            }
            handleSendUnsubscribe()
        }
    }, [currentUS?.symbol, isConnected, isFocused, period])

    useEffect(() => {
        if (!currentUS?.symbol) {
            setGoodsRWA({})
            return
        }

        setGoodsRWA({
            close: currentUS?.price,
            change: currentUS?.todaysChange,
            change_prec: currentUS?.todaysChangePerc,
        })
    }, [currentUS?.symbol])

    const displayPrice = hasValue(goodsRWA?.close) ? goodsRWA.close : currentUS?.price
    const displayChange = hasValue(goodsRWA?.change) ? goodsRWA.change : currentUS?.todaysChange
    const displayChangePrec = hasValue(goodsRWA?.change_prec)
        ? goodsRWA.change_prec
        : currentUS?.todaysChangePerc
    const hasDisplayPrice = hasValue(displayPrice)
    const hasDisplayChange = hasValue(displayChange) && hasValue(displayChangePrec)
    const isNegativeChange = Number(displayChange) < 0

    // console.log('[ searchValue ] >', searchValue)
    // console.warn('[ index---currentUS ] >', currentUS)

    // console.log('[ usSharesInput ] >', usSharesInput)

    return (
        <VStack className="w-full">
            <HStack className="items-center justify-between w-full" style={styles.container}>
                <HStack className="items-center w-7/12" style={styles.leftContent}>
                    {currentUS.name && currentUS.symbol ? (
                        <VStack className="items-start" style={styles.titleBlock}>
                            <View className="flex-row items-center">
                                <Text
                                    className="text-[--color-text-subtle]"
                                    style={styles.nameText}
                                >
                                    {`${
                                        (i18n.language == 'zh'
                                            ? currentUS.name_zh
                                            : currentUS.name) + ' - MSX'
                                    }`}
                                </Text>
                            </View>
                            <View className="flex-row items-center">
                                <Text
                                    className="font-bold text-[--color-text]"
                                    style={styles.symbolText}
                                >
                                    {`${currentUS.symbol + '.M'}`}
                                </Text>
                            </View>
                        </VStack>
                    ) : (
                        <SkeletonLoading
                            background={theme === 'light' ? '#d9d9d9' : '#555555'}
                            highlight={theme === 'light' ? '#ffffff' : '#666666'}
                        >
                            <VStack className="items-start" style={styles.titleBlock}>
                                <View
                                    className="bg-[--color-background-primary100]"
                                    style={styles.nameSkeleton}
                                />
                                <View
                                    className="bg-[--color-background-primary100]"
                                    style={styles.symbolSkeleton}
                                />
                            </VStack>
                        </SkeletonLoading>
                    )}
                </HStack>
                <VStack className="items-end flex-1" style={styles.priceBlock}>
                    {hasDisplayPrice ? (
                        <Text
                            className="text-[--color-text] font-semibold"
                            style={styles.priceText}
                        >
                            {'$' + displayPrice}
                        </Text>
                    ) : (
                        <SkeletonLoading
                            background={theme === 'light' ? '#d9d9d9' : '#555555'}
                            highlight={theme === 'light' ? '#ffffff' : '#666666'}
                        >
                            <View
                                className="bg-[--color-background-primary100]"
                                style={styles.priceSkeleton}
                            />
                        </SkeletonLoading>
                    )}
                    {hasDisplayChange ? (
                        <Text
                            className={`font-[500] text-right ${
                                isNegativeChange
                                    ? 'text-[--color-text-down]'
                                    : 'text-[--color-text-up]'
                            }`}
                            style={styles.changeText}
                        >
                            {isNegativeChange
                                ? '-$' +
                                  formatNumber(Math.abs(Number(displayChange)))
                                : '$' +
                                  formatNumber(Math.abs(Number(displayChange)))}{' '}
                            (
                            {truncateDecimals(displayChangePrec, 2) + '%'}
                            )
                        </Text>
                    ) : (
                        <SkeletonLoading
                            background={theme === 'light' ? '#d9d9d9' : '#555555'}
                            highlight={theme === 'light' ? '#ffffff' : '#666666'}
                        >
                            <View
                                className="bg-[--color-background-primary100]"
                                style={styles.changeSkeleton}
                            />
                        </SkeletonLoading>
                    )}
                </VStack>
            </HStack>
        </VStack>
    )
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: scaleUp(16),
        marginTop: scaleUp(16),
    },
    leftContent: {
        gap: scaleUp(4),
    },
    titleBlock: {
        gap: scaleUpVertical(8),
    },
    nameText: {
        width: scaleUp(240),
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
    },
    symbolText: {
        fontSize: scaleUpFont(20),
        lineHeight: scaleUpFont(26),
    },
    nameSkeleton: {
        width: scaleUp(112),
        height: scaleUpVertical(12),
        borderRadius: scaleUp(4),
    },
    symbolSkeleton: {
        width: scaleUp(80),
        height: scaleUpVertical(16),
        borderRadius: scaleUp(4),
    },
    priceBlock: {
        gap: scaleUpVertical(8),
    },
    priceText: {
        fontSize: scaleUpFont(16),
        lineHeight: scaleUpFont(22),
    },
    changeText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
    },
    priceSkeleton: {
        width: scaleUp(80),
        height: scaleUpVertical(16),
        borderRadius: scaleUp(4),
    },
    changeSkeleton: {
        width: scaleUp(96),
        height: scaleUpVertical(16),
        borderRadius: scaleUp(4),
    },
})

export default DetailHeader
