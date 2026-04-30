import { View, StyleSheet, Pressable } from 'react-native'
import { useState, useEffect, useRef, useCallback } from 'react'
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
import { useNavigation, StackActions } from '@react-navigation/native'
import Icon from '@/components/Icon'
import FavoriteIcon from '@/assets/icon/FavoriteIcon'
import { favoriteAdd, favoriteCheck, favoriteDelete } from '@/api/us-trade.js'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import { useToast } from '@/hooks/useToast.jsx'
import { jsTheme } from '@/theme/jstheme'
import KlineIcon from '@/assets/icon/trade/KlineIcon'
import AppText from '@/components/AppText'
import ContractDialog, {
    CONTRACT_DIALOG_INITIAL_TAB,
} from '@/views/contract/components/ContractDialog'
import Blurred3DBadge from '@/components/Blurred3DImage'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)
const hasValue = (value) => value !== undefined && value !== null && value !== ''
const normalizeSymbol = (value) => String(value || '').replace(/\.M$/i, '')
const isKlineMessageForSymbol = (message, symbol) => {
    const targetSymbol = normalizeSymbol(symbol)
    const messageSymbol = String(message?.symbol || '')

    if (!targetSymbol || !messageSymbol) return false

    return (
        messageSymbol.includes(`_${targetSymbol}_`) ||
        normalizeSymbol(messageSymbol) === targetSymbol ||
        messageSymbol.includes(targetSymbol)
    )
}

const DetailHeader = ({
    currentUS,
    showChartButton = true,
    forceContractDialogDark = false,
    forceFavoriteDark = false,
}) => {
    const isFocused = useIsFocused()
    const { period, theme, isLoggedIn } = useSelector((state) => state.user)
    const navigation = useNavigation()

    const { t } = useTranslation()
    const { requireLogin } = useRequireLogin()
    const toast = useToast()
    const [isFavorite, setIsFavorite] = useState(currentUS?.is_favorite || false)
    const currentSymbolRef = useRef('')
    const contractDialogRef = useRef(null)

    // 首帧就用入口/列表带过来的快照价填充，避免先渲染骨架后才出现价格
    const [goodsRWA, setGoodsRWA] = useState(() => {
        if (currentUS?.symbol) {
            return {
                close: currentUS?.price,
                change: currentUS?.todaysChange,
                change_prec: currentUS?.todaysChangePerc,
            }
        }
        return {}
    })

    const openContractDialog = useCallback(() => {
        contractDialogRef.current?.present()
    }, [])

    const handleContractSelect = useCallback(
        (symbol) => {
            contractDialogRef.current?.close()
            if (!symbol) return
            navigation.navigate('ContractDetails', { symbol })
        },
        [navigation],
    )

    useEffect(() => {
        currentSymbolRef.current = currentUS?.symbol || ''
    }, [currentUS?.symbol])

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

    // 用 ref 持有最新订阅参数，便于在 onOpen / 切换 symbol 时取最新值
    const subscribeArgsRef = useRef({ symbol: '', period: 'time' })
    const wantsSubscribeRef = useRef(false)
    useEffect(() => {
        subscribeArgsRef.current = { symbol: currentUS?.symbol || '', period }
        wantsSubscribeRef.current = !!(currentUS?.symbol && isFocused)
    }, [currentUS?.symbol, period, isFocused])

    // 标记上次已订阅的 symbol+period，避免 onOpen 与 useEffect 同时触发导致重复订阅
    const lastSubscribedRef = useRef({ symbol: '', period: '' })

    const buildChannel = useCallback((sym, per) => {
        const prefix = (sym || '').includes('.HK')
            ? 2
            : (sym || '').includes('USDT')
              ? 3
              : 1
        return `${prefix}_${sym}_${per == 'time' ? '1m' : per}`
    }, [])

    // sendRef + onMessageRef：让 useWebSocket 的回调始终拿到最新闭包，
    // 同时保证 useWebSocket options 自身不需要重新订阅
    const sendRef = useRef(null)

    const sendSubscribe = useCallback(
        (sym, per) => {
            const symbol = sym || subscribeArgsRef.current.symbol
            const periodVal = per || subscribeArgsRef.current.period
            if (!symbol || !sendRef.current) return
            sendRef.current({
                action: 'subscribe',
                symbol: buildChannel(symbol, periodVal),
                marklist: [],
            })
        },
        [buildChannel],
    )
    const sendUnsubscribe = useCallback(
        (sym, per) => {
            const symbol = sym || subscribeArgsRef.current.symbol
            const periodVal = per || subscribeArgsRef.current.period
            if (!symbol || !sendRef.current) return
            sendRef.current({
                action: 'unsubscribe',
                symbol: buildChannel(symbol, periodVal),
            })
        },
        [buildChannel],
    )

    const { isConnected, connect, send, resetReconnectAttempts } = useWebSocket({
        // WS 一连上立刻订阅，跳过等 isConnected state propagation + 旧的 50ms 等待
        onOpen: () => {
            if (!wantsSubscribeRef.current) return
            const { symbol, period: per } = subscribeArgsRef.current
            if (!symbol) return
            sendSubscribe(symbol, per)
            lastSubscribedRef.current = { symbol, period: per }
        },
        onMessage: (message) => {
            if (!isKlineMessageForSymbol(message, currentSymbolRef.current)) return

            const hasQuoteFields =
                hasValue(message?.close) ||
                hasValue(message?.change) ||
                hasValue(message?.change_prec)

            if (hasQuoteFields) {
                setGoodsRWA((prev) => {
                    const next = {
                        ...prev,
                        ...message,
                    }
                    const hasChanged =
                        prev?.close !== next.close ||
                        prev?.change !== next.change ||
                        prev?.change_prec !== next.change_prec ||
                        prev?.high !== next.high ||
                        prev?.low !== next.low ||
                        prev?.volume !== next.volume ||
                        prev?.timestamp !== next.timestamp

                    return hasChanged ? next : prev
                })
            }
            emitter.emit('kline', message)
        },
        onError: (error) => {
            console.error('WebSocket error:', error)
        },
        autoReconnect: true,
        reconnectInterval: 10000,
    })

    sendRef.current = send

    // 订阅切换：symbol / period 变更时立即先取消旧订阅、再订阅新的，不再等 50ms
    useEffect(() => {
        if (!currentUS?.symbol) return

        if (!isFocused) {
            // 离焦只取消订阅，保留连接，避免下次进入又走一次 WS 握手
            if (lastSubscribedRef.current.symbol) {
                sendUnsubscribe(
                    lastSubscribedRef.current.symbol,
                    lastSubscribedRef.current.period,
                )
                lastSubscribedRef.current = { symbol: '', period: '' }
            }
            return
        }

        if (!isConnected) {
            resetReconnectAttempts()
            connect()
            // 连接还未 OPEN，订阅会由 onOpen 回调里发出
            return
        }

        const last = lastSubscribedRef.current
        if (last.symbol === currentUS.symbol && last.period === period) return

        if (last.symbol) {
            sendUnsubscribe(last.symbol, last.period)
        }
        sendSubscribe(currentUS.symbol, period)
        lastSubscribedRef.current = { symbol: currentUS.symbol, period }

        return () => {
            // 切换/卸载时取消当前订阅
            if (lastSubscribedRef.current.symbol) {
                sendUnsubscribe(
                    lastSubscribedRef.current.symbol,
                    lastSubscribedRef.current.period,
                )
                lastSubscribedRef.current = { symbol: '', period: '' }
            }
        }
    }, [
        currentUS?.symbol,
        isConnected,
        isFocused,
        period,
        connect,
        resetReconnectAttempts,
        sendSubscribe,
        sendUnsubscribe,
    ])

    // 与 goodsRWA 的 useState 懒初始化保持同步：mount 时已经填过快照价，不要再触发一次 setState
    const lastSymbolRef = useRef(currentUS?.symbol)
    useEffect(() => {
        if (!currentUS?.symbol) {
            setGoodsRWA({})
            lastSymbolRef.current = undefined
            return
        }

        const isSymbolChanged = lastSymbolRef.current !== currentUS.symbol
        lastSymbolRef.current = currentUS.symbol

        setGoodsRWA((prev) => {
            // 同 symbol 下 WS 已经推过实时价（带 timestamp），快照价不能倒回
            if (!isSymbolChanged && hasValue(prev?.timestamp)) return prev
            const base = isSymbolChanged ? {} : prev
            const nextClose = currentUS?.price ?? base?.close
            const nextChange = currentUS?.todaysChange ?? base?.change
            const nextChangePrec = currentUS?.todaysChangePerc ?? base?.change_prec
            // 内容没变就直接返回原 ref，避免无意义 re-render
            if (
                prev?.close === nextClose &&
                prev?.change === nextChange &&
                prev?.change_prec === nextChangePrec
            ) {
                return prev
            }
            return {
                ...base,
                close: nextClose,
                change: nextChange,
                change_prec: nextChangePrec,
            }
        })
    }, [
        currentUS?.symbol,
        currentUS?.price,
        currentUS?.todaysChange,
        currentUS?.todaysChangePerc,
    ])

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
            <HStack className="justify-between items-center w-full gap-[10px]" style={styles.container}>
                <Pressable onPress={() => navigation.goBack()} style={{ width: 22 }}>
                    <Icon size={18} className="text-[--color-text]" icon="&#xe6e1;" />
                </Pressable>
                {!showChartButton && (
                    <View className="flex-row items-center justify-center p-[2px] bg-[--color-background-primary100] rounded-full">
                        <Blurred3DBadge
                            src={currentUS?.icon}
                            containerSize={scaleUp(28)}
                            size={scaleUp(22)}
                            symbol={currentUS?.symbol}
                        />
                    </View>
                )}
                <HStack className="flex-1 justify-between items-center" style={styles.leftContent}>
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
                                <Icon
                                    size={scaleUp(18)}
                                    className="text-[--color-text]"
                                    icon="&#xe62a;"
                                />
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
                                        {'$' + displayPrice}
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
                    <HStack className="gap-2 justify-end items-center">
                        {isLoggedIn ? (
                            <Pressable
                                onPress={handleFollow}
                                className="flex-row justify-center items-center"
                                style={styles.favoriteButton}
                            >
                                <FavoriteIcon {...favoriteIconProps} isCheck={isFavorite} />
                            </Pressable>
                        ) : null}

                        {showChartButton ? (
                            <Pressable
                                onPress={handleChartPress}
                                className="flex-row justify-center items-center"
                                style={styles.favoriteButton}
                            >
                                <KlineIcon size={scaleUp(16)} />
                            </Pressable>
                        ) : null}
                    </HStack>
                </HStack>
            </HStack>
            <ContractDialog
                initialActiveTab={CONTRACT_DIALOG_INITIAL_TAB.RWA}
                ref={contractDialogRef}
                forceDark={forceContractDialogDark}
                onSelect={handleContractSelect}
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
