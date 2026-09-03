import { View, StyleSheet, Pressable } from 'react-native'
import Animated from 'react-native-reanimated'
import { useState, useEffect, useRef, useCallback } from 'react'
import { useBottomSheetArrowAnimation } from '@/features/trade/contract/hooks/useBottomSheetArrowAnimation'
import { HStack, VStack } from '@/components/ui'
import { useTranslation } from 'react-i18next'
// import { useIsFocused } from '@react-navigation/native'
import SkeletonLoading from 'expo-skeleton-loading'
import { truncateDecimals } from '@/utils/utils.js'
import { useSelector } from 'react-redux'
// import { emitter } from '@/utils/bus'
// import { useWebSocket } from '@/hooks/useWebSocket'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'
import { useNavigation, StackActions } from '@react-navigation/native'
import Icon from '@/components/Icon'
import FavoriteIcon from '@/assets/icon/FavoriteIcon'
import { favoriteAdd, favoriteCheck, favoriteDelete } from '@/api/us-trade.js'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import { useToast } from '@/hooks/useToast.jsx'
import { jsTheme } from '@/theme/jstheme'
import KlineIcon from '@/assets/icon/trade/KlineIcon'
import AppText from '@/components/AppText'
import ContractDialogV2 from '@/views/contract/components/contract-picker-v2/ContractDialogV2'
import Blurred3DBadge from '@/components/Blurred3DImage'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'
import { buildContractDetailsRouteParams } from '@/features/trade/shared/utils/contractDetailsRoute'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)
const hasValue = (value) => value !== undefined && value !== null && value !== ''
// const normalizeSymbol = (value) => String(value || '').replace(/\.M$/i, '')
// const isKlineMessageForSymbol = (message, symbol) => {
//     const targetSymbol = normalizeSymbol(symbol)
//     const messageSymbol = String(message?.symbol || '')

//     if (!targetSymbol || !messageSymbol) return false

//     return (
//         messageSymbol.includes(`_${targetSymbol}_`) ||
//         normalizeSymbol(messageSymbol) === targetSymbol ||
//         messageSymbol.includes(targetSymbol)
//     )
// }

const DetailHeader = ({
    currentUS,
    showChartButton = true,
    forceContractDialogDark = false,
    forceFavoriteDark = false,
}) => {
    const [goodsRWA, setGoodsRWA] = useState({})
    // const isFocused = useIsFocused()
    const { theme, isLoggedIn } = useSelector((state) => state.user)
    const navigation = useNavigation()

    const { t } = useTranslation()
    const { requireLogin } = useRequireLogin()
    const toast = useToast()
    const [isFavorite, setIsFavorite] = useState(currentUS?.is_favorite || false)
    const [contractPickerOpen, setContractPickerOpen] = useState(false)
    // const currentSymbolRef = useRef('')
    const contractDialogRef = useRef(null)
    const {
        animatedStyle: pickerArrowAnimatedStyle,
        openArrow,
        syncArrow,
    } = useBottomSheetArrowAnimation()

    useEffect(() => {
        syncArrow(contractPickerOpen)
    }, [contractPickerOpen, syncArrow])

    const openContractDialog = useCallback(() => {
        openArrow()
        contractDialogRef.current?.present()
    }, [openArrow])

    const handleContractSelect = useCallback(
        (symbol) => {
            setContractPickerOpen(false)
            contractDialogRef.current?.close()
            if (!symbol) return
            navigation.navigate(
                'ContractDetails',
                buildContractDetailsRouteParams({ symbol, mode: 'rwaContract' }),
            )
        },
        [navigation],
    )

    // useEffect(() => {
    //     currentSymbolRef.current = currentUS?.symbol || ''
    // }, [currentUS?.symbol])

    useEffect(() => {
        setIsFavorite(currentUS?.is_favorite || false)
    }, [currentUS?.is_favorite, currentUS?.symbol])

    useEffect(() => {
        if (!isLoggedIn || !currentUS?.symbol) return
        getFavoriteCheck()
    }, [currentUS?.symbol, isLoggedIn])

    const getFavoriteCheck = async () => {
        const params = {
            symbol: currentUS.symbol,
            type: 1,
        }

        const res = await favoriteCheck(params)
        if (res.extra.code == 0) {
            setIsFavorite(res.data.is_favorite)
        }
    }

    const handleFollow = async () => {
        requireLogin(
            async () => {
                if (!currentUS?.symbol) return

                try {
                    if (isFavorite) {
                        setIsFavorite(false)

                        await favoriteDelete({
                            symbol: currentUS.symbol,
                            type: 1,
                        })
                        toast.show({
                            message: t('trade_tutorials_tooltips_remove_from_favorites'),
                            duration: 2000,
                            position: 'center',
                            offset: -20,
                            type: 'success',
                        })
                    } else {
                        setIsFavorite(true)

                        await favoriteAdd({
                            symbol: currentUS.symbol,
                            type: 1,
                        })
                        toast.show({
                            message: t('stonks_add_to_favorites'),
                            duration: 2000,
                            position: 'center',
                            offset: -20,
                            type: 'success',
                        })
                    }

                    getFavoriteCheck()
                } catch (error) {
                    setIsFavorite(isFavorite)
                    toast.show({
                        message: error?.message || t('commonall_error_toast'),
                        type: 'error',
                    })
                }
            },
            { stack: 'Stonks100DetailsV2' },
        )
    }

    const handleChartPress = () => {
        const payload =
            currentUS && Object.keys(currentUS).length > 0
                ? currentUS
                : detailInfo && Object.keys(detailInfo).length > 0
                  ? detailInfo
                  : null

        if (!payload?.symbol) return

        // 如果栈里已经有相同标的的 K 线页，直接回退过去，避免来回切换导致栈无限增长
        const navState = navigation.getState?.()
        const routes = navState?.routes || []
        for (let i = routes.length - 2; i >= 0; i--) {
            const r = routes[i]
            if (
                r?.name === 'Stonks100ChartDetailsV2' &&
                (r?.params?.symbol === payload.symbol ||
                    r?.params?.detailInfo?.symbol === payload.symbol)
            ) {
                navigation.dispatch(StackActions.pop(routes.length - 1 - i))
                return
            }
        }

        navigation.dispatch(StackActions.replace('Stonks100ChartDetailsV2', payload))
    }

    // K 线/行情订阅已统一由 chart-details 的 TradeRealtime（useTradeRealtimeMarket）处理，避免重复 WebSocket。
    // const { isConnected, connect, disconnect, send, resetReconnectAttempts } = useWebSocket({
    //     onMessage: (message) => {
    //         if (!isKlineMessageForSymbol(message, currentSymbolRef.current)) return
    //
    //         const hasQuoteFields =
    //             hasValue(message?.close) ||
    //             hasValue(message?.change) ||
    //             hasValue(message?.change_prec)
    //
    //         if (hasQuoteFields) {
    //             setGoodsRWA((prev) => {
    //                 const next = {
    //                     ...prev,
    //                     ...message,
    //                 }
    //                 const hasChanged =
    //                     prev?.close !== next.close ||
    //                     prev?.change !== next.change ||
    //                     prev?.change_prec !== next.change_prec ||
    //                     prev?.high !== next.high ||
    //                     prev?.low !== next.low ||
    //                     prev?.volume !== next.volume ||
    //                     prev?.timestamp !== next.timestamp
    //
    //                 return hasChanged ? next : prev
    //             })
    //         }
    //         emitter.emit('kline', message)
    //     },
    //     onError: (error) => {
    //         console.error('WebSocket error:', error)
    //     },
    //     autoReconnect: true,
    //     reconnectInterval: 10000,
    // })
    //
    // const handleSendSubscribe = () => {
    //     if (isConnected && currentUS?.symbol) {
    //         console.log('[ 开始订阅 ] >', 'subscribe', currentUS.symbol, period)
    //         send({
    //             action: 'subscribe',
    //             symbol: `${
    //                 (currentUS?.symbol || '').includes('.HK')
    //                     ? 2
    //                     : (currentUS?.symbol || '').includes('USDT')
    //                       ? 3
    //                       : 1
    //             }_${currentUS.symbol}_${period == 'time' ? '1m' : period}`,
    //             marklist: [],
    //         })
    //     }
    // }
    // const handleSendUnsubscribe = () => {
    //     if (isConnected && currentUS?.symbol) {
    //         console.log('[ 取消订阅 ] >', 'unsubscribe', currentUS.symbol, period)
    //         send({
    //             action: 'unsubscribe',
    //             symbol: `${
    //                 (currentUS?.symbol || '').includes('.HK')
    //                     ? 2
    //                     : (currentUS?.symbol || '').includes('USDT')
    //                       ? 3
    //                       : 1
    //             }_${currentUS.symbol}_${period == 'time' ? '1m' : period}`,
    //         })
    //     }
    // }
    //
    // useEffect(() => {
    //     if (!currentUS?.symbol) return
    //
    //     if (!isFocused) {
    //         handleSendUnsubscribe()
    //         disconnect(1000, 'Screen unfocused')
    //         return
    //     }
    //
    //     if (!isConnected) {
    //         resetReconnectAttempts()
    //         connect()
    //     }
    //
    //     let timerId = null
    //
    //     if (isConnected) {
    //         timerId = setTimeout(() => {
    //             handleSendSubscribe()
    //         }, 100)
    //     }
    //
    //     return () => {
    //         if (timerId) {
    //             clearTimeout(timerId)
    //         }
    //         handleSendUnsubscribe()
    //     }
    // }, [
    //     currentUS?.symbol,
    //     isConnected,
    //     isFocused,
    //     period,
    //     connect,
    //     disconnect,
    //     resetReconnectAttempts,
    // ])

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
    }, [currentUS?.symbol, currentUS?.price, currentUS?.todaysChange, currentUS?.todaysChangePerc])

    const displayPrice = hasValue(goodsRWA?.close) ? goodsRWA.close : currentUS?.price
    const displayChange = hasValue(goodsRWA?.change) ? goodsRWA.change : currentUS?.todaysChange
    const displayChangePrec = hasValue(goodsRWA?.change_prec)
        ? goodsRWA.change_prec
        : currentUS?.todaysChangePerc
    const skeletonBackground = theme === 'light' ? '#d9d9d9' : '#555555'
    const skeletonHighlight = theme === 'light' ? '#ffffff' : '#666666'
    const hasDisplaySymbol = hasValue(currentUS?.symbol)
    const hasDisplayPrice = hasValue(displayPrice)
    const hasDisplayChange = hasValue(displayChange) && hasValue(displayChangePrec)
    const isNegativeChange = Number(displayChange) < 0
    const favoriteIconProps = forceFavoriteDark
        ? {
              fill: isFavorite ? '#FEAE2B' : '#000000',
              borderColor: isFavorite ? '#FEAE2B' : '#ffffff',
          }
        : {}

    const renderSkeleton = (style) => (
        <SkeletonLoading background={skeletonBackground} highlight={skeletonHighlight}>
            <View className="bg-[--color-background-primary100]" style={style} />
        </SkeletonLoading>
    )

    return (
        <>
            <HStack
                className="justify-between items-center w-full gap-[10px]"
                style={styles.container}
            >
                <Pressable onPress={() => navigation.goBack()} style={{ width: 22 }}>
                    <Icon size={18} className="text-[--color-text]" icon="&#xe6e1;" />
                </Pressable>
                {!showChartButton && (
                    <View className="flex-row items-center justify-center">
                        <Blurred3DBadge
                            src={currentUS?.icons}
                            containerSize={scaleUp(28)}
                            size={scaleUp(28)}
                            symbol={currentUS?.symbol}
                            forceDark
                            circular
                        />
                    </View>
                )}
                <HStack className="items-center justify-between flex-1" style={styles.leftContent}>
                    <VStack style={styles.headerInfo}>
                        {hasDisplaySymbol ? (
                            <Pressable onPress={openContractDialog} style={styles.symbolRow}>
                                <AppText
                                    className="font-[500] text-[--color-text]"
                                    style={styles.symbolText}
                                    fontFamily="medium"
                                    useFontForAllLanguages
                                >
                                    {`${currentUS.symbol + '.M'}`}
                                </AppText>
                                <AppText
                                    className="font-[500] text-[--color-text]"
                                    style={styles.symbolText}
                                    fontFamily="medium"
                                    useFontForAllLanguages
                                >
                                    /USDT
                                </AppText>
                                <Animated.View style={pickerArrowAnimatedStyle}>
                                    <Icon
                                        size={scaleUp(18)}
                                        className="text-[--color-text]"
                                        icon="&#xe62a;"
                                    />
                                </Animated.View>
                            </Pressable>
                        ) : (
                            renderSkeleton(styles.headerTitleSkeleton)
                        )}
                        {showChartButton && (
                            <HStack className="" style={styles.priceBlock}>
                                {hasDisplayPrice ? (
                                    <AppText
                                        className="text-[--color-text] font-[500]"
                                        style={styles.changeText}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {'$' + formatNumberWithCommasFixed2(displayPrice)}
                                    </AppText>
                                ) : (
                                    renderSkeleton(styles.priceSkeleton)
                                )}
                                {hasDisplayChange ? (
                                    <HStack className="flex-row items-center">
                                        <Icon
                                            size={scaleUp(18)}
                                            className={`font-[500] mt-0.5 ${
                                                isNegativeChange
                                                    ? 'text-[--color-text-down]'
                                                    : 'rotate-180 text-[--color-text-up]'
                                            }`}
                                            icon="&#xe62a;"
                                        />
                                        <AppText
                                            className={`font-[500] flex flex-row items-center text-right ${
                                                isNegativeChange
                                                    ? 'text-[--color-text-down]'
                                                    : 'text-[--color-text-up]'
                                            }`}
                                            style={styles.changeText}
                                            fontFamily="medium"
                                            useFontForAllLanguages
                                        >
                                            {truncateDecimals(displayChangePrec, 2) + '%'}
                                        </AppText>
                                    </HStack>
                                ) : (
                                    renderSkeleton(styles.changeSkeleton)
                                )}
                            </HStack>
                        )}
                    </VStack>
                    <HStack className="items-center justify-end gap-2">
                        {isLoggedIn ? (
                            <Pressable
                                onPress={handleFollow}
                                className="flex-row items-center justify-center"
                                style={styles.favoriteButton}
                            >
                                <FavoriteIcon {...favoriteIconProps} isCheck={isFavorite} />
                            </Pressable>
                        ) : null}

                        {showChartButton ? (
                            <Pressable
                                onPress={handleChartPress}
                                className="flex-row items-center justify-center"
                                style={styles.favoriteButton}
                            >
                                <KlineIcon size={scaleUp(16)} />
                            </Pressable>
                        ) : null}
                    </HStack>
                </HStack>
            </HStack>
            <ContractDialogV2
                initialPrimaryTab="spot"
                initialCategory="rwa"
                ref={contractDialogRef}
                forceDark={forceContractDialogDark}
                onContractPickerOpenChange={setContractPickerOpen}
                // onSelect={handleContractSelect}
            />
        </>
    )
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: scaleUp(16),
    },
    leftContent: {
        gap: scaleUp(4),
    },
    headerInfo: {
        justifyContent: 'center',
    },
    symbolRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    symbolText: {
        fontSize: scaleUpFont(20),
        lineHeight: scaleUpFont(26),
    },
    symbolTextWeak: {
        fontSize: scaleUpFont(17),
        lineHeight: scaleUpFont(24),
    },
    headerTitleSkeleton: {
        width: scaleUp(116),
        height: scaleUpVertical(20),
        borderRadius: scaleUp(4),
        marginBottom: scaleUpVertical(6),
    },
    priceBlock: {
        gap: scaleUpVertical(4),
    },
    changeText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
    },
    priceSkeleton: {
        width: scaleUp(88),
        height: scaleUpVertical(20),
        borderRadius: scaleUp(4),
    },
    changeSkeleton: {
        width: scaleUp(108),
        height: scaleUpVertical(20),
        borderRadius: scaleUp(4),
    },
    favoriteButton: {
        borderRadius: scaleUp(4),
        padding: scaleUp(4),
    },
})

export default DetailHeader
