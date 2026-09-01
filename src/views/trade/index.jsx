import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { View } from 'react-native'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import { useDispatch, useSelector } from 'react-redux'

import { shouldHideRwaMarketCategoriesForRegion } from '@/constants/market'
import TradePageShell from '@/features/trade/shared/components/TradePageShell'
import TradePageSymbolHeader from '@/features/trade/shared/components/TradePageSymbolHeader'
import TradeModeTabs from '@/features/trade/shared/components/TradeModeTabs'
import { EMPTY_TRADE_SYMBOL, TRADE_MODES, normalizeTradeModeSymbol } from '@/features/trade/shared/constants/tradeModes'
import { useTradeModeRoute } from '@/features/trade/shared/hooks/useTradeModeRoute'
import { useTradePageSymbol } from '@/features/trade/shared/hooks/useTradePageSymbol'
import { useSyncTradeRealtimeTarget } from '@/features/trade/shared/hooks/useSyncTradeRealtimeTarget'
import HomeFloatingResource from '@/features/resource-position/components/HomeFloatingResource'
import useResourcePopup from '@/features/resource-position/hooks/useResourcePopup'
import { RESOURCE_PAGE } from '@/features/resource-position/constants'
import SharedContractPortfolioBottom from '@/features/trade/contract/components/SharedContractPortfolioBottom'
import SharedContractConfigBar from '@/features/trade/contract/components/SharedContractConfigBar'
import { useContractAccountState } from '@/features/trade/contract/hooks/useContractAccountState'
import SpotTradeView from '@/features/trade/spot'
import RwaContractView from '@/features/trade/rwa-contract'
import CryptoContractView from '@/features/trade/crypto-contract'
import CryptoSpotView from '@/features/trade/crypto-spot'
import { setTradeDefaultSymbolsByMode } from '@/store/slices/app-slice'
import { buildOpeningSeedFromRoute, useOpeningQuoteMask } from '@/features/opening-countdown'

export default function TradePage({ route }) {
    const dispatch = useDispatch()

    // 站内资源位弹窗（交易页）
    useResourcePopup(RESOURCE_PAGE.TRADE)
    const navigation = useNavigation()
    const {
        mode: initialMode,
        symbol: initialSymbol,
        params: routeParams,
    } = useTradeModeRoute(route)
    const [activeMode, setActiveMode] = useState(initialMode)
    const [spotDetail, setSpotDetail] = useState(null)
    const regionCountryCode = useSelector((state) => state.appFlags.regionCountryCode)
    const tradeDefaultSymbolsByMode = useSelector(
        (state) => state.appFlags.tradeDefaultSymbolsByMode,
    )
    const contractPositions = useSelector(
        (state) => state.tradeContract.accountState.positions || [],
    )
    const currentContractDetail = useSelector((state) => state.tradeContract.currentDetail)
    const hideRwaForRegion = shouldHideRwaMarketCategoriesForRegion(regionCountryCode)
    const visibleModes = useMemo(
        () =>
            hideRwaForRegion
                ? TRADE_MODES.filter((item) => item.key !== 'spot' && item.key !== 'rwaContract')
                : TRADE_MODES,
        [hideRwaForRegion],
    )
    // const visibleModes = useMemo(() => {
    //     // 暂时隐藏「加密货币」(cryptoSpot) Tab，保留底层逻辑以便后续恢复
    //     const modes = TRADE_MODES.filter((item) => item.key !== 'cryptoSpot')
    //     return hideRwaForRegion
    //         ? modes.filter((item) => item.key !== 'spot' && item.key !== 'rwaContract')
    //         : modes
    // }, [hideRwaForRegion])
    const { symbol, setSymbolForMode, symbolsByMode } = useTradePageSymbol({
        mode: activeMode,
        initialSymbol,
        defaultSymbolsByMode: tradeDefaultSymbolsByMode,
    })

    // 仅在路由显式带开盘字段、且 symbol 一致时生效；换币/切 Tab 清参后为空，不影响已开盘交易
    const openingSeed = useMemo(
        () => buildOpeningSeedFromRoute(routeParams, symbol),
        [
            routeParams?.openTime,
            routeParams?.open_time,
            routeParams?.openStatus,
            routeParams?.open_status,
            routeParams?.symbol,
            symbol,
        ],
    )

    const hasExplicitRouteTarget = Boolean(route?.params?.mode && route?.params?.symbol)

    const resolveActiveMode = useCallback(
        (mode) => {
            if (hideRwaForRegion && (mode === 'spot' || mode === 'rwaContract')) {
                return 'cryptoContract'
            }
            return mode
        },
        [hideRwaForRegion],
    )

    // 切 Tab / 换品种时写回 route.params，避免从详情返回后被旧的 mode 覆盖
    const syncTradeRouteParams = useCallback(
        (mode, nextSymbol) => {
            if (!mode || !nextSymbol) return
            const resolvedMode = resolveActiveMode(mode)
            // 地区限制把 spot/rwaContract 重定向到 cryptoContract 时，
            // 传入的是原模式（如 RWA 现货）的品种，不能直接挂到币币合约上，
            // 否则会出现「币币合约 + 现货品种」。此时改用目标模式自身的品种。
            const resolvedSymbol =
                resolvedMode === mode
                    ? nextSymbol
                    : symbolsByMode[resolvedMode] ||
                      tradeDefaultSymbolsByMode?.[resolvedMode] ||
                      EMPTY_TRADE_SYMBOL
            if (!resolvedSymbol) return
            navigation.setParams({
                mode: resolvedMode,
                symbol: resolvedSymbol,
                // 用 undefined 清掉开盘种子；null/0 均不是合法未开盘态（未开盘为 2）
                openTime: undefined,
                openStatus: undefined,
            })
        },
        [navigation, resolveActiveMode, symbolsByMode, tradeDefaultSymbolsByMode],
    )

    const isRegionBlockedRouteMode =
        hideRwaForRegion && (initialMode === 'spot' || initialMode === 'rwaContract')

    const syncFromRouteParams = useCallback(() => {
        // 仅在外部导航显式传入 mode/symbol 时同步（如详情页点「交易」）。
        // 用户直接点底部 Tab 进入时不带 params，保留本地 activeMode。
        if (!hasExplicitRouteTarget) return
        const resolvedMode = resolveActiveMode(initialMode)
        setActiveMode(resolvedMode)
        // US 等地区禁止 RWA：只切 Tab，不把顶部 symbol 改成 RWA/spot 品种（保留当前币本位 symbol）
        if (!isRegionBlockedRouteMode) {
            setSymbolForMode(resolvedMode, initialSymbol)
        }
    }, [
        hasExplicitRouteTarget,
        initialMode,
        initialSymbol,
        isRegionBlockedRouteMode,
        resolveActiveMode,
        setSymbolForMode,
    ])

    const enforceRegionMode = useCallback(() => {
        setActiveMode((prev) => {
            const next = resolveActiveMode(prev)
            return prev === next ? prev : next
        })
    }, [resolveActiveMode])

    // 页面重新获得焦点时：对齐外部导航传入的 mode/symbol，并修正 US 等地区限制
    useFocusEffect(
        useCallback(() => {
            syncFromRouteParams()
            enforceRegionMode()
        }, [syncFromRouteParams, enforceRegionMode]),
    )

    // route.params 变化时同步（用户已在本页、参数当场更新的场景）
    useEffect(() => {
        syncFromRouteParams()
    }, [syncFromRouteParams])

    useEffect(() => {
        if (!symbol) return
        if (route?.params?.mode && route?.params?.symbol) return

        syncTradeRouteParams(activeMode, symbol)
    }, [activeMode, route?.params?.mode, route?.params?.symbol, symbol, syncTradeRouteParams])

    useEffect(() => {
        if (!activeMode || !symbol) return

        dispatch(
            setTradeDefaultSymbolsByMode({
                [activeMode]: symbol,
            }),
        )
    }, [activeMode, dispatch, symbol])

    // activeMode 落入 spot/rwaContract 时修正（如直接点 Tab 进入、地区信息异步加载完）
    useEffect(() => {
        enforceRegionMode()
    }, [enforceRegionMode, activeMode])

    const handleModeChange = useCallback(
        (nextMode) => {
            const resolvedMode = resolveActiveMode(nextMode)
            const nextSymbol =
                symbolsByMode[resolvedMode] ||
                tradeDefaultSymbolsByMode?.[resolvedMode] ||
                EMPTY_TRADE_SYMBOL

            setActiveMode(resolvedMode)
            syncTradeRouteParams(resolvedMode, nextSymbol)
        },
        [resolveActiveMode, symbolsByMode, syncTradeRouteParams, tradeDefaultSymbolsByMode],
    )

    const handleContractSymbolSelect = useCallback(
        (nextSymbol, selection) => {
            if (!nextSymbol) return
            const rawMode = selection?.selectionMode || activeMode
            const nextMode = resolveActiveMode(rawMode)
            const resolvedSymbol = normalizeTradeModeSymbol(nextMode, nextSymbol)

            setSymbolForMode(nextMode, resolvedSymbol)

            if (nextMode !== activeMode) {
                setActiveMode(nextMode)
            }
            syncTradeRouteParams(nextMode, resolvedSymbol)
        },
        [activeMode, resolveActiveMode, setSymbolForMode, syncTradeRouteParams],
    )
    // 用字符串做内容比较：contractPositions 每次轮询都是新引用，但 symbol 列表不变时
    // marklistKey 是同一个字符串，marklist 引用保持稳定，避免 WebSocket 重新订阅
    const marklistKey =
        activeMode === 'spot' || activeMode === 'cryptoSpot'
            ? ''
            : Array.from(
                  new Set(contractPositions.map((item) => item?.symbol).filter(Boolean)),
              ).join(',')
    const marklist = useMemo(() => (marklistKey ? marklistKey.split(',') : []), [marklistKey])

    useSyncTradeRealtimeTarget({ mode: activeMode, symbol, marklist })

    const contractDetailForMask =
        currentContractDetail?.symbol && String(currentContractDetail.symbol) === String(symbol)
            ? currentContractDetail
            : null
    const { maskQuoteForOpening, onOpeningContentVisibleChange } = useOpeningQuoteMask(
        `${activeMode}:${symbol || ''}`,
        spotDetail,
        contractDetailForMask,
        openingSeed,
    )

    // 离开现货类模式时清掉现货详情缓存
    useEffect(() => {
        if (activeMode !== 'spot' && activeMode !== 'cryptoSpot') {
            setSpotDetail(null)
        }
    }, [activeMode, symbol])

    const isContractMode = activeMode === 'rwaContract' || activeMode === 'cryptoContract'
    const contractType =
        activeMode === 'rwaContract' ? 1 : activeMode === 'cryptoContract' ? 3 : null
    // 合约账户状态在交易页顶层统一轮询，下单区与底部持仓区共用，避免重复请求 pos/list、summary。
    const accountState = useContractAccountState({
        symbol: isContractMode ? symbol : undefined,
        contractType,
    })

    // 现货类 content 只在模式或品种切换时重建；合约区单独渲染以便注入共享 accountState。
    const nonContractContent = useMemo(() => {
        if (activeMode === 'cryptoSpot') {
            return (
                <CryptoSpotView
                    symbol={symbol}
                    openingSeed={openingSeed}
                    onSpotDetailSync={setSpotDetail}
                    onOpeningContentVisibleChange={onOpeningContentVisibleChange}
                />
            )
        }

        if (activeMode === 'spot') {
            return (
                <SpotTradeView
                    symbol={symbol}
                    openingSeed={openingSeed}
                    onSpotDetailSync={setSpotDetail}
                    onOpeningContentVisibleChange={onOpeningContentVisibleChange}
                />
            )
        }

        return null
    }, [activeMode, onOpeningContentVisibleChange, openingSeed, symbol])

    const content = isContractMode ? (
        activeMode === 'rwaContract' ? (
            <RwaContractView
                symbol={symbol}
                accountState={accountState}
                openingSeed={openingSeed}
                onOpeningContentVisibleChange={onOpeningContentVisibleChange}
            />
        ) : (
            <CryptoContractView
                symbol={symbol}
                accountState={accountState}
                openingSeed={openingSeed}
                onOpeningContentVisibleChange={onOpeningContentVisibleChange}
            />
        )
    ) : (
        nonContractContent
    )

    const contractBottom = isContractMode ? (
        <SharedContractPortfolioBottom
            mode={activeMode}
            symbol={symbol}
            accountState={accountState}
        />
    ) : null
    const contractStickyHeader = isContractMode ? (
        <SharedContractConfigBar mode={activeMode} symbol={symbol} />
    ) : null

    return (
        <View className="flex-1">
            <TradePageShell
                modeTabs={
                    <TradeModeTabs
                        activeMode={activeMode}
                        onChange={handleModeChange}
                        modes={visibleModes}
                    />
                }
                symbolHeader={
                    <TradePageSymbolHeader
                        activeMode={activeMode}
                        symbol={symbol}
                        spotDetail={spotDetail}
                        onContractSymbolSelect={handleContractSymbolSelect}
                        maskQuoteForOpening={maskQuoteForOpening}
                    />
                }
                stickyHeader={contractStickyHeader}
                content={content}
                bottomArea={contractBottom}
            />
            <HomeFloatingResource page={RESOURCE_PAGE.TRADE} />
        </View>
    )
}
