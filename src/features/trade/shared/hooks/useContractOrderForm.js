import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

export function useContractOrderForm({
    symbol,
    bestPrice = '',
    bestPriceIsFromMarket = false,
    initialMarginMode = 1,
    initialLeverage = 1,
    initialQuantityUnit = 'USDT',
} = {}) {
    const { t } = useTranslation()
    const prevSymbolRef = useRef(symbol)
    const pendingLimitPriceSymbolRef = useRef(null)
    const [orderType, setOrderType] = useState('market')
    const [price, setPrice] = useState('')
    const [quantity, setQuantity] = useState('')
    const [quantityUnit, setQuantityUnit] = useState(initialQuantityUnit || 'USDT')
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

    useLayoutEffect(() => {
        // 在浏览器绘制前对齐共享单位，避免切页时先短暂显示默认 USDT 再跳到币种模式。
        const nextUnit = initialQuantityUnit || 'USDT'
        if (!nextUnit || nextUnit === quantityUnit) return

        setQuantityInputSource('manual')
        setQuantityUnit(nextUnit)
        setQuantity('')
        resetAmountSelection()
    }, [initialQuantityUnit, quantityUnit, resetAmountSelection])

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

    // 切换交易对：标记待同步；价格在下方 effect 写入（与顶栏行情同源）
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
            pendingLimitPriceSymbolRef.current = symbol
        }
    }, [orderType, resetAmountSelection, symbol])

    // 待同步期间随 bestPrice 更新；拿到实时行情后与顶栏对齐并结束同步
    useEffect(() => {
        if (orderType !== 'limit' || !bestPrice || !symbol) return
        if (pendingLimitPriceSymbolRef.current !== symbol) return

        setPrice(bestPrice)
        if (bestPriceIsFromMarket) {
            pendingLimitPriceSymbolRef.current = null
        }
    }, [bestPrice, bestPriceIsFromMarket, orderType, symbol])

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
