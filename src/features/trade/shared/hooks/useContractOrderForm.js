import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

export function useContractOrderForm({
    symbol,
    bestPrice = '',
    initialMarginMode = 1,
    initialLeverage = 1,
} = {}) {
    const { t } = useTranslation()
    const prevSymbolRef = useRef(symbol)
    const pendingLimitPriceSyncRef = useRef(false)
    const [orderType, setOrderType] = useState('market')
    const [price, setPrice] = useState('')
    const [quantity, setQuantity] = useState('')
    const [quantityUnit, setQuantityUnit] = useState('USDT')
    const [amountPercent, setAmountPercent] = useState(0)
    const [marginMode, setMarginMode] = useState(initialMarginMode)
    const [leverage, setLeverage] = useState(Number(initialLeverage || 1))
    const [quantityInputSource, setQuantityInputSource] = useState('manual')
    const [tpSlEnabled, setTpSlEnabled] = useState(false)
    const [takeProfitPrice, setTakeProfitPrice] = useState('')
    const [stopLossPrice, setStopLossPrice] = useState('')

    const orderTypeOptions = useMemo(
        () => [
            {
                value: 'limit',
                label: t('stonks_limit_order'),
                description: t('rwa_limit_order_desc'),
            },
            {
                value: 'market',
                label: t('stonks_market_order'),
                description: t('rwa_market_order_desc'),
            },
        ],
        [t],
    )

    const resetAmountSelection = useCallback(() => {
        setAmountPercent(0)
    }, [])

    const handleBestPricePress = useCallback(() => {
        setPrice(bestPrice)
    }, [bestPrice])

    const handleSliderStageChange = useCallback((stage) => {
        setQuantityInputSource('slider')
        setAmountPercent(stage * 25)
    }, [])

    const handleSliderPercentChange = useCallback((percent) => {
        setQuantityInputSource('slider')
        setAmountPercent(percent)
    }, [])

    const handleOrderTypeChange = useCallback(
        (nextOrderType) => {
            setOrderType(nextOrderType)
            setQuantityInputSource('manual')
            resetAmountSelection()

            if (nextOrderType === 'market') {
                setPrice('')
            } else if (nextOrderType === 'limit' && !price && bestPrice) {
                setPrice(bestPrice)
            }
        },
        [bestPrice, price, resetAmountSelection],
    )

    const handlePriceChange = useCallback(
        (nextPrice) => {
            setQuantityInputSource('manual')
            setPrice(nextPrice)
            resetAmountSelection()
        },
        [resetAmountSelection],
    )

    const handleQuantityChange = useCallback(
        (nextQuantity) => {
            setQuantityInputSource('manual')
            setQuantity(nextQuantity)
            resetAmountSelection()
        },
        [resetAmountSelection],
    )

    const handleQuantityUnitChange = useCallback(
        (nextUnit) => {
            if (!nextUnit || nextUnit === quantityUnit) return
            setQuantityInputSource('manual')
            setQuantityUnit(nextUnit)
            setQuantity('')
            resetAmountSelection()
        },
        [quantityUnit, resetAmountSelection],
    )

    const handleTpSlEnabledChange = useCallback((checked) => {
        setTpSlEnabled(!!checked)
        if (!checked) {
            setTakeProfitPrice('')
            setStopLossPrice('')
        }
    }, [])

    const handleTakeProfitPriceChange = useCallback((next) => {
        setTakeProfitPrice(next)
    }, [])

    const handleStopLossPriceChange = useCallback((next) => {
        setStopLossPrice(next)
    }, [])

    useEffect(() => {
        if (initialMarginMode != null) {
            setMarginMode(initialMarginMode)
        }
    }, [initialMarginMode])

    useEffect(() => {
        if (initialLeverage != null) {
            setLeverage(Number(initialLeverage || 1))
        }
    }, [initialLeverage])

    // 切换交易对时清空限价并等待新行情（对齐旧版 Order.jsx：避免仍展示上一币种价格）
    useEffect(() => {
        if (!symbol) return
        if (prevSymbolRef.current === symbol) return

        prevSymbolRef.current = symbol
        setQuantity('')
        resetAmountSelection()
        setTakeProfitPrice('')
        setStopLossPrice('')
        setTpSlEnabled(false)

        if (orderType === 'limit') {
            pendingLimitPriceSyncRef.current = true
            setPrice('')
        }
    }, [orderType, resetAmountSelection, symbol])

    // 新币种行情到达后写入限价
    useEffect(() => {
        if (!pendingLimitPriceSyncRef.current) return
        if (orderType !== 'limit' || !bestPrice) return

        setPrice(bestPrice)
        pendingLimitPriceSyncRef.current = false
    }, [bestPrice, orderType])

    return {
        orderType,
        setOrderType,
        price,
        setPrice,
        quantity,
        setQuantity,
        quantityUnit,
        setQuantityUnit,
        quantityInputSource,
        amountPercent,
        setAmountPercent,
        marginMode,
        setMarginMode,
        leverage,
        setLeverage,
        orderTypeOptions,
        resetAmountSelection,
        handleBestPricePress,
        handleSliderStageChange,
        handleSliderPercentChange,
        handleOrderTypeChange,
        handlePriceChange,
        handleQuantityChange,
        handleQuantityUnitChange,
        tpSlEnabled,
        takeProfitPrice,
        stopLossPrice,
        setTakeProfitPrice,
        setStopLossPrice,
        handleTpSlEnabledChange,
        handleTakeProfitPriceChange,
        handleStopLossPriceChange,
    }
}
