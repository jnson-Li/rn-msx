import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'

import { favoriteAdd, favoriteCheck, favoriteDelete } from '@/api/us-trade'
import TradePerpetualBadge from '@/features/trade/shared/components/TradePerpetualBadge'
import TradeSymbolHeader from '@/features/trade/shared/components/TradeSymbolHeader'
import { useTradeMarketRealtime } from '@/features/trade/shared/context/TradeRealtimeContext'
import { useSymbolFavorite } from '@/features/trade/shared/hooks/useSymbolFavorite'
import { useBottomSheetArrowAnimation } from '@/features/trade/contract/hooks/useBottomSheetArrowAnimation'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import { useToast } from '@/hooks/useToast.jsx'
import navigation from '@/navigation/navigation'
import { getTradeHeaderDisplaySymbol } from '@/features/trade/shared/utils/tradeDisplaySymbol'
import { formatMarketCryptoSpotBaseSymbol } from '@/utils/marketCryptoSpotSymbol'
import {
    buildStonks100ChartNavParams,
    findRwaStockInList,
    normalizeRwaChartSymbol,
} from '@/utils/rwaSpotChartNav'
import { useSpotTicker } from '@/views/spot-details/hooks/useSpotTicker'
import { isMiniTickerDashPlaceholder } from '@/features/market/realtime/miniTickerUtils'
// import ContractDialog, {
//     CONTRACT_DIALOG_INITIAL_TAB,
// } from '@/views/contract/components/ContractDialog'
import ContractDialogV2 from '@/views/contract/components/contract-picker-v2/ContractDialogV2'

/**
 * 交易页顶栏（模式切换时不随子视图卸载）
 */
export default function TradePageSymbolHeader({
    activeMode,
    symbol,
    spotDetail,
    contractDetailOverride,
    onContractSymbolSelect,
    forceContractDialogDark = false,
    showChartButton = true,
    showPriceBlock = true,
    showSymbolIcon = false,
    compact = false,
    disableSymbolPicker = false,
    spotCryptoDetailLayout = false,
    maskQuoteForOpening = false,
}) {
    const { market } = useTradeMarketRealtime()
    const theme = useSelector((state) => state.user.theme)
    const stonkList = useSelector((state) => state.deal.stonkList)
    const currentContractDetail = useSelector((state) => state.tradeContract.currentDetail)
    const favoritesVersion = useSelector((state) => state.favorite.favoritesVersion)
    const nav = useNavigation()
    const { t } = useTranslation()
    const { requireLogin } = useRequireLogin()
    const toast = useToast()
    const contractDialogRef = useRef(null)
    const {
        animatedStyle: symbolArrowAnimatedStyle,
        openArrow: openSymbolArrow,
        syncArrow: syncSymbolArrow,
    } = useBottomSheetArrowAnimation()

    const [spotIsFavorite, setSpotIsFavorite] = useState(false)
    const spotFavoritePendingRef = useRef(false)

    // 现货类模式（RWA 现货 / 数字货币现货）共用同一套顶栏展示与收藏逻辑
    const isSpotLike = activeMode === 'spot' || activeMode === 'cryptoSpot'
    // 数字货币现货走新的 spot 专用 WS（MSX@ticker），不复用老行情 socket
    const isCryptoSpot = activeMode === 'cryptoSpot'
    const spotTicker = useSpotTicker(isCryptoSpot ? symbol : '')

    const rwaFavorite = useSymbolFavorite({
        symbol: activeMode === 'rwaContract' ? symbol : '',
        type: 2,
    })
    const cryptoFavoriteType = spotCryptoDetailLayout ? 5 : 3
    const cryptoFavoriteSymbol = spotCryptoDetailLayout
        ? formatMarketCryptoSpotBaseSymbol(symbol).replace(/\.M$/i, '')
        : symbol
    const cryptoFavorite = useSymbolFavorite({
        symbol: activeMode === 'cryptoContract' ? cryptoFavoriteSymbol : '',
        type: cryptoFavoriteType,
    })

    const contractBadge = useMemo(() => <TradePerpetualBadge />, [])

    const hasValue = useCallback(
        (value) => value !== undefined && value !== null && value !== '',
        [],
    )
    const hasNumericQuote = useCallback(
        (value) =>
            hasValue(value) &&
            !isMiniTickerDashPlaceholder(value) &&
            Number.isFinite(Number(value)),
        [hasValue],
    )
    const isSameContractSymbol = useCallback(
        (left, right) => String(left || '').trim() === String(right || '').trim(),
        [],
    )
    const contractDetail = useMemo(() => {
        if (isSpotLike) return null
        if (contractDetailOverride) return contractDetailOverride
        // 只有全局缓存里的 symbol 和当前页面一致时才复用，
        // 否则头部会短暂闪出上一次打开过的合约。
        if (
            !currentContractDetail ||
            !isSameContractSymbol(currentContractDetail?.symbol, symbol)
        ) {
            return null
        }
        return currentContractDetail
    }, [activeMode, contractDetailOverride, currentContractDetail, isSameContractSymbol, symbol])

    const spotSymbol = isSpotLike ? symbol : spotDetail?.symbol
    const spotFavoriteType = isCryptoSpot ? 5 : 1
    const spotFavoriteSymbol = isCryptoSpot
        ? formatMarketCryptoSpotBaseSymbol(spotSymbol).replace(/\.M$/i, '')
        : spotSymbol

    const spotPreview = useMemo(() => {
        if (!isSpotLike || !symbol) return null
        if (spotDetail?.symbol === symbol) return spotDetail
        return findRwaStockInList(stonkList, symbol)
    }, [isSpotLike, symbol, spotDetail, stonkList])

    const fetchSpotFavoriteStatus = useCallback(async () => {
        if (!spotFavoriteSymbol || !isSpotLike) return
        try {
            const res = await favoriteCheck({
                symbol: spotFavoriteSymbol,
                type: spotFavoriteType,
            })
            if (res?.extra?.code === 0) {
                setSpotIsFavorite(res.data.is_favorite)
            }
        } catch (error) {
            console.warn('[TradePageSymbolHeader] fetchSpotFavoriteStatus error:', error)
        }
    }, [isSpotLike, spotFavoriteSymbol, spotFavoriteType])

    // useEffect(() => {
    //     if (activeMode !== 'spot') return
    //     if (spotDetail?.symbol === symbol) {
    //         setSpotIsFavorite(spotDetail?.is_favorite || false)
    //     }
    // }, [activeMode, spotDetail?.is_favorite, spotDetail?.symbol, symbol])

    useFocusEffect(
        useCallback(() => {
            fetchSpotFavoriteStatus()
        }, [fetchSpotFavoriteStatus]),
    )

    useEffect(() => {
        if (!isSpotLike) return
        if (favoritesVersion === 0) return

        fetchSpotFavoriteStatus()
    }, [isSpotLike, favoritesVersion, fetchSpotFavoriteStatus])

    const handleSpotFavoritePress = useCallback(() => {
        requireLogin(
            async () => {
                if (!spotFavoriteSymbol || spotFavoritePendingRef.current) return

                const previousValue = spotIsFavorite
                const nextValue = !previousValue
                spotFavoritePendingRef.current = true
                setSpotIsFavorite(nextValue)

                try {
                    if (nextValue) {
                        await favoriteAdd({
                            symbol: spotFavoriteSymbol,
                            type: spotFavoriteType,
                        })
                    } else {
                        await favoriteDelete({
                            symbol: spotFavoriteSymbol,
                            type: spotFavoriteType,
                        })
                    }

                    toast.show({
                        message: nextValue
                            ? t('stonks_add_to_favorites')
                            : t('trade_tutorials_tooltips_remove_from_favorites'),
                        duration: 2000,
                        position: 'center',
                        offset: -20,
                        type: 'success',
                    })
                } catch (error) {
                    setSpotIsFavorite(previousValue)
                    toast.show({
                        message: error?.message || t('commonall_error_toast'),
                        duration: 2000,
                        position: 'center',
                        offset: -20,
                        type: 'error',
                    })
                    console.warn('[TradePageSymbolHeader] toggle spot favorite error:', error)
                } finally {
                    spotFavoritePendingRef.current = false
                }

                fetchSpotFavoriteStatus()
            },
            { stack: 'Stonks100DetailsV2' },
        )
    }, [
        spotFavoriteSymbol,
        spotFavoriteType,
        fetchSpotFavoriteStatus,
        spotIsFavorite,
        requireLogin,
        t,
        toast,
    ])

    const handleSymbolPress = useCallback(() => {
        openSymbolArrow()
        contractDialogRef.current?.present()
    }, [openSymbolArrow])

    const handleChartPress = useCallback(() => {
        if (isSpotLike) {
            if (!symbol) return
            const routeSymbol = normalizeRwaChartSymbol(symbol)
            const preview = spotPreview ?? { symbol }
            const params = buildStonks100ChartNavParams(preview) ?? { symbol: routeSymbol }
            // 进详情前同步路由，与交易页 Tab 一致
            nav.setParams({ mode: activeMode, symbol: routeSymbol })
            // 数字货币现货走自己的 K线页（新接口），与 RWA 现货分开
            nav.navigate(
                isCryptoSpot ? 'CryptoSpotChartDetails' : 'Stonks100ChartDetailsV2',
                params,
            )
            return
        }
        if (!symbol) return
        // 进详情前同步路由，与交易页 Tab 一致
        nav.setParams({ mode: activeMode, symbol })
        navigation.navigate('ContractDetails', { symbol, mode: activeMode })
    }, [activeMode, nav, spotPreview, symbol, isSpotLike, isCryptoSpot])

    const displaySymbol = useMemo(() => {
        if (spotCryptoDetailLayout && symbol) {
            const base = formatMarketCryptoSpotBaseSymbol(symbol) || String(symbol).trim()
            return base ? `${base} / USDT` : undefined
        }
        return getTradeHeaderDisplaySymbol(activeMode, symbol)
    }, [activeMode, spotCryptoDetailLayout, symbol])

    const symbolIconSrc = isSpotLike
        ? (spotPreview?.icon ?? spotDetail?.icon)
        : contractDetail?.icon

    const displayPrice = isCryptoSpot
        ? hasNumericQuote(spotTicker?.latestPrice)
            ? spotTicker.latestPrice
            : isMiniTickerDashPlaceholder(spotTicker?.latestPrice)
              ? spotTicker.latestPrice
              : spotPreview?.price
        : isSpotLike
          ? hasNumericQuote(market?.latestPrice) &&
            normalizeRwaChartSymbol(market?.symbol) === normalizeRwaChartSymbol(symbol)
              ? market.latestPrice
              : isMiniTickerDashPlaceholder(market?.latestPrice) &&
                  normalizeRwaChartSymbol(market?.symbol) === normalizeRwaChartSymbol(symbol)
                ? market.latestPrice
                : spotPreview?.price
          : hasNumericQuote(market?.latestPrice)
            ? market.latestPrice
            : isMiniTickerDashPlaceholder(market?.latestPrice)
              ? market.latestPrice
              : contractDetail?.price

    const displayChange = isCryptoSpot
        ? hasNumericQuote(spotTicker?.change)
            ? spotTicker.change
            : isMiniTickerDashPlaceholder(spotTicker?.change)
              ? spotTicker.change
              : spotPreview?.todaysChange
        : isSpotLike
          ? hasNumericQuote(market?.change) &&
            normalizeRwaChartSymbol(market?.symbol) === normalizeRwaChartSymbol(symbol)
              ? market.change
              : spotPreview?.todaysChange
          : hasNumericQuote(market?.change)
            ? market.change
            : contractDetail?.diffValue

    const displayChangePercent = isCryptoSpot
        ? hasNumericQuote(spotTicker?.changePercent)
            ? spotTicker.changePercent
            : isMiniTickerDashPlaceholder(spotTicker?.changePercent)
              ? spotTicker.changePercent
              : spotPreview?.todaysChangePerc
        : isSpotLike
          ? hasNumericQuote(market?.changePercent) &&
            normalizeRwaChartSymbol(market?.symbol) === normalizeRwaChartSymbol(symbol)
              ? market.changePercent
              : isMiniTickerDashPlaceholder(market?.changePercent) &&
                  normalizeRwaChartSymbol(market?.symbol) === normalizeRwaChartSymbol(symbol)
                ? market.changePercent
                : spotPreview?.todaysChangePerc
          : hasNumericQuote(market?.changePercent)
            ? market.changePercent
            : isMiniTickerDashPlaceholder(market?.changePercent)
              ? market.changePercent
              : contractDetail?.upDownsScope

    const isFavorite = isSpotLike
        ? spotIsFavorite
        : activeMode === 'rwaContract'
          ? rwaFavorite.isFavorite
          : cryptoFavorite.isFavorite

    const onFavoritePress = isSpotLike
        ? handleSpotFavoritePress
        : activeMode === 'rwaContract'
          ? rwaFavorite.onFavoritePress
          : cryptoFavorite.onFavoritePress

    const dialogInitialPrimaryTab = isSpotLike ? 'spot' : 'futures'
    const dialogInitialCategory =
        activeMode === 'spot'
            ? 'rwa'
            : activeMode === 'cryptoSpot'
              ? 'crypto'
              : activeMode === 'rwaContract'
                ? 'rwa_futures'
                : 'crypto_futures'
    const precision = isSpotLike ? spotPreview?.pricePrecision : contractDetail?.pricePrecision

    // 顶栏价格/涨跌骨架：等 HTTP 详情就绪后再展示（WS 可先到，但不提前揭骨架）
    const isHttpQuoteReady = isSpotLike
        ? !!symbol && spotDetail?.symbol === symbol && spotDetail?.__httpDetailReady === true
        : !!contractDetail

    const resolvedPrice = !isHttpQuoteReady
        ? undefined
        : maskQuoteForOpening || isMiniTickerDashPlaceholder(displayPrice)
          ? '--'
          : displayPrice
    const resolvedChange = !isHttpQuoteReady
        ? undefined
        : maskQuoteForOpening
          ? '--'
          : displayChange
    const resolvedChangePercent = !isHttpQuoteReady
        ? undefined
        : maskQuoteForOpening || isMiniTickerDashPlaceholder(displayChangePercent)
          ? '--'
          : displayChangePercent

    return (
        <>
            <TradeSymbolHeader
                displaySymbol={displaySymbol}
                price={resolvedPrice}
                precision={isHttpQuoteReady ? precision : undefined}
                change={resolvedChange}
                changePercent={resolvedChangePercent}
                theme={theme}
                badge={isSpotLike || spotCryptoDetailLayout ? undefined : contractBadge}
                showFavoriteButton={!disableSymbolPicker || spotCryptoDetailLayout}
                isFavorite={isFavorite}
                onFavoritePress={onFavoritePress}
                onChartPress={handleChartPress}
                onSymbolPress={disableSymbolPicker ? undefined : handleSymbolPress}
                symbolArrowAnimatedStyle={symbolArrowAnimatedStyle}
                activeMode={activeMode}
                showChartButton={showChartButton}
                showPriceBlock={showPriceBlock}
                showSymbolIcon={showSymbolIcon}
                symbolIconSrc={symbolIconSrc}
                symbolIconBadge={symbol}
                compact={compact}
                forceFavoriteDark={forceContractDialogDark}
            />

            {/* 
            <ContractDialog
                key={activeMode}
                ref={contractDialogRef}
                initialActiveTab={dialogInitialTab}
                preferSelectionCallback
                onContractPickerOpenChange={syncSymbolArrow}
                onSelect={(nextSymbol, selection) => {
                    const nextMode = selection?.selectionMode
                    if (!nextSymbol) return
                    if (nextSymbol === symbol && (!nextMode || nextMode === activeMode)) return
                    onContractSymbolSelect?.(nextSymbol, selection)
                }}
            />
            */}

            {!disableSymbolPicker ? (
                <ContractDialogV2
                    key={activeMode}
                    ref={contractDialogRef}
                    forceDark={forceContractDialogDark}
                    initialPrimaryTab={dialogInitialPrimaryTab}
                    initialCategory={dialogInitialCategory}
                    preferSelectionCallback
                    onContractPickerOpenChange={syncSymbolArrow}
                    onSelect={(nextSymbol, selection) => {
                        const nextMode = selection?.selectionMode
                        if (!nextSymbol) return
                        if (nextSymbol === symbol && (!nextMode || nextMode === activeMode)) return
                        onContractSymbolSelect?.(nextSymbol, selection)
                    }}
                />
            ) : null}
        </>
    )
}
