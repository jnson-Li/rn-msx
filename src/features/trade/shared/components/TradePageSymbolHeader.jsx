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

    const rwaFavorite = useSymbolFavorite({
        symbol: activeMode === 'rwaContract' ? symbol : '',
        type: 2,
    })
    const cryptoFavorite = useSymbolFavorite({
        symbol: activeMode === 'cryptoContract' ? symbol : '',
        type: 3,
    })

    const contractBadge = useMemo(() => <TradePerpetualBadge />, [])

    const hasValue = useCallback(
        (value) => value !== undefined && value !== null && value !== '',
        [],
    )
    const isSameContractSymbol = useCallback(
        (left, right) => String(left || '').trim() === String(right || '').trim(),
        [],
    )
    const contractDetail = useMemo(() => {
        if (activeMode === 'spot') return null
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

    const spotSymbol = activeMode === 'spot' ? symbol : spotDetail?.symbol

    const spotPreview = useMemo(() => {
        if (activeMode !== 'spot' || !symbol) return null
        if (spotDetail?.symbol === symbol) return spotDetail
        return findRwaStockInList(stonkList, symbol)
    }, [activeMode, symbol, spotDetail, stonkList])

    const fetchSpotFavoriteStatus = useCallback(async () => {
        if (!spotSymbol || activeMode !== 'spot') return
        try {
            const res = await favoriteCheck({
                symbol: spotSymbol,
                type: 1,
            })
            if (res?.extra?.code === 0) {
                setSpotIsFavorite(res.data.is_favorite)
            }
        } catch (error) {
            console.warn('[TradePageSymbolHeader] fetchSpotFavoriteStatus error:', error)
        }
    }, [activeMode, spotSymbol])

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

    // useEffect(() => {
    //     if (activeMode !== 'spot') return

    //     fetchSpotFavoriteStatus()
    // }, [activeMode, favoritesVersion, fetchSpotFavoriteStatus])

    const handleSpotFavoritePress = useCallback(() => {
        requireLogin(
            async () => {
                if (!spotSymbol) return

                if (spotIsFavorite) {
                    setSpotIsFavorite(false)
                    await favoriteDelete({
                        symbol: spotSymbol,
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
                    setSpotIsFavorite(true)
                    await favoriteAdd({
                        symbol: spotSymbol,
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

                fetchSpotFavoriteStatus()
            },
            { stack: 'Stonks100DetailsV2' },
        )
    }, [spotSymbol, fetchSpotFavoriteStatus, spotIsFavorite, requireLogin, t, toast])

    const handleSymbolPress = useCallback(() => {
        openSymbolArrow()
        contractDialogRef.current?.present()
    }, [openSymbolArrow])

    const handleChartPress = useCallback(() => {
        if (activeMode === 'spot') {
            if (!symbol) return
            const routeSymbol = normalizeRwaChartSymbol(symbol)
            const preview = spotPreview ?? { symbol }
            const params = buildStonks100ChartNavParams(preview) ?? { symbol: routeSymbol }
            // 进详情前同步路由，与交易页 Tab 一致
            nav.setParams({ mode: activeMode, symbol: routeSymbol })
            nav.navigate('Stonks100ChartDetailsV2', params)
            return
        }
        if (!symbol) return
        // 进详情前同步路由，与交易页 Tab 一致
        nav.setParams({ mode: activeMode, symbol })
        navigation.navigate('ContractDetails', { symbol, mode: activeMode })
    }, [activeMode, nav, spotPreview, symbol])

    const displaySymbol = useMemo(() => {
        if (spotCryptoDetailLayout && symbol) {
            const base = formatMarketCryptoSpotBaseSymbol(symbol) || String(symbol).trim()
            return base ? `${base} / USDT` : undefined
        }
        return getTradeHeaderDisplaySymbol(activeMode, symbol)
    }, [activeMode, spotCryptoDetailLayout, symbol])

    const symbolIconSrc =
        activeMode === 'spot' ? (spotPreview?.icon ?? spotDetail?.icon) : contractDetail?.icon

    const displayPrice =
        activeMode === 'spot'
            ? hasValue(market?.latestPrice) &&
              normalizeRwaChartSymbol(market?.symbol) === normalizeRwaChartSymbol(symbol)
                ? market.latestPrice
                : spotPreview?.price
            : hasValue(market?.latestPrice)
              ? market.latestPrice
              : contractDetail?.price

    const displayChange =
        activeMode === 'spot'
            ? hasValue(market?.change) &&
              normalizeRwaChartSymbol(market?.symbol) === normalizeRwaChartSymbol(symbol)
                ? market.change
                : spotPreview?.todaysChange
            : hasValue(market?.change)
              ? market.change
              : contractDetail?.diffValue

    const displayChangePercent =
        activeMode === 'spot'
            ? hasValue(market?.changePercent) &&
              normalizeRwaChartSymbol(market?.symbol) === normalizeRwaChartSymbol(symbol)
                ? market.changePercent
                : spotPreview?.todaysChangePerc
            : hasValue(market?.changePercent)
              ? market.changePercent
              : contractDetail?.upDownsScope

    const isFavorite =
        activeMode === 'spot'
            ? spotIsFavorite
            : activeMode === 'rwaContract'
              ? rwaFavorite.isFavorite
              : cryptoFavorite.isFavorite

    const onFavoritePress =
        activeMode === 'spot'
            ? handleSpotFavoritePress
            : activeMode === 'rwaContract'
              ? rwaFavorite.onFavoritePress
              : cryptoFavorite.onFavoritePress

    const dialogInitialPrimaryTab = activeMode === 'spot' ? 'spot' : 'futures'
    const dialogInitialCategory =
        activeMode === 'spot'
            ? 'rwa'
            : activeMode === 'rwaContract'
              ? 'rwa_futures'
              : 'crypto_futures'
    const precision =
        activeMode === 'spot' ? spotPreview?.pricePrecision : contractDetail?.pricePrecision
    return (
        <>
            <TradeSymbolHeader
                displaySymbol={displaySymbol}
                price={displayPrice}
                precision={precision}
                change={displayChange}
                changePercent={displayChangePercent}
                theme={theme}
                badge={activeMode === 'spot' || spotCryptoDetailLayout ? undefined : contractBadge}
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
