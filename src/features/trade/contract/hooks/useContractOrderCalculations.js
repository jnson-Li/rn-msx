import { useEffect, useMemo } from 'react'
import { calculateActualMargin } from '@/views/contract/utils'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'

function toSafeNumber(value) {
    const nextValue = Number(value)
    return Number.isFinite(nextValue) ? nextValue : 0
}

function formatAmount(value, decimals = 2) {
    return toSafeNumber(value).toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    })
}

function toDisplayAmount(value, decimals = 2) {
    // 这里走截断（向零截断），不做四舍五入，避免展示值大于实际可用。
    return toSafeNumber(formatNumberWithCommasFixed2(value, '0.00', decimals))
}

function formatPlain(value, decimals = 6) {
    const nextValue = toSafeNumber(value)
    return nextValue.toFixed(decimals).replace(/\.?0+$/, '')
}

const DEFAULT_QUANTITY_PRECISION = 3
const AMOUNT_PRECISION = 2

export function useContractOrderCalculations({
    form,
    accountState,
    currentPrice,
    holdMarginRate,
    quantityPrecision = DEFAULT_QUANTITY_PRECISION,
}) {
    // 可用余额由账户状态统一提供；当前口径是“余额 + 负向未实现盈亏”。
    const availableBalance = useMemo(
        () => toSafeNumber(accountState?.availableBalance),
        [accountState?.availableBalance],
    )

    // 杠杆为 0 或非法时统一回退为 1，避免后续保证金计算被除 0。
    const leverage = useMemo(() => {
        const nextLeverage = toSafeNumber(form?.leverage)
        return nextLeverage > 0 ? nextLeverage : 1
    }, [form?.leverage])

    // 成交价口径：
    // - 限价单优先使用用户输入的限价
    // - 市价单回退到当前最新价
    const effectivePrice = useMemo(() => {
        if (form?.orderType === 'limit') {
            const limitPrice = toSafeNumber(form?.price)
            if (limitPrice > 0) return limitPrice
        }
        return toSafeNumber(currentPrice)
    }, [currentPrice, form?.orderType, form?.price])

    // 最大可开总金额：可用余额 * 杠杆。
    const maxOpenAmount = useMemo(() => {
        return availableBalance * leverage
    }, [availableBalance, leverage])

    // 最大可开数量：总金额 / 成交价。
    const maxOpenQuantity = useMemo(() => {
        if (effectivePrice <= 0) return 0
        return maxOpenAmount / effectivePrice
    }, [effectivePrice, maxOpenAmount])

    useEffect(() => {
        if (!form) return

        // 只有当最近一次操作来自滑块时，才由百分比反推输入框值。
        // 手动输入模式下不主动回填，避免覆盖用户输入。
        if (form.quantityInputSource !== 'slider') return

        if (form.amountPercent <= 0) {
            form.setQuantity('')
            return
        }

        // 根据滑块百分比先算目标总金额，再按当前单位回填输入框：
        // - USDT：直接回填金额
        // - 标的数量：回填 数量 = 总金额 / 成交价
        const totalAmount = maxOpenAmount * (toSafeNumber(form.amountPercent) / 100)

        if (form.quantityUnit === 'USDT') {
            form.setQuantity(formatPlain(totalAmount, AMOUNT_PRECISION))
            return
        }

        if (effectivePrice <= 0) {
            form.setQuantity('')
            return
        }

        form.setQuantity(formatPlain(totalAmount / effectivePrice, quantityPrecision))
    }, [
        effectivePrice,
        form?.amountPercent,
        form?.quantityUnit,
        form?.quantityInputSource,
        form?.setQuantity,
        maxOpenAmount,
        quantityPrecision,
    ])

    // 当前输入对应的总金额：
    // - 单位是 USDT 时，输入值本身就是总金额
    // - 单位是标的数量时，按 数量 * 成交价 换算
    const totalAmount = useMemo(() => {
        const inputValue = toSafeNumber(form?.quantity)
        if (inputValue <= 0) return 0

        if (form?.quantityUnit === 'USDT') {
            return inputValue
        }

        return inputValue * effectivePrice
    }, [effectivePrice, form?.quantity, form?.quantityUnit])

    // 保证金口径：总金额 / 杠杆（保留数值，展示时再格式化）。
    const requiredMargin = useMemo(() => {
        if (totalAmount <= 0 || leverage <= 0) return 0
        return totalAmount / leverage
    }, [leverage, totalAmount])

    const liquidationPrices = useMemo(() => {
        const openPrice = toSafeNumber(effectivePrice)
        const openValue = toSafeNumber(totalAmount)
        const maintainRate = toSafeNumber(holdMarginRate)

        //  if (openPrice <= 0 || openValue <= 0 || maintainRate <= 0)
        if (openPrice <= 0 || openValue <= 0) {
            return {
                longPrice: '--',
                shortPrice: '--',
            }
        }

        const maintainMargin = openValue * maintainRate

        let totalMargin = 0
        if (form?.marginMode === 1) {
            totalMargin = availableBalance
        } else {
            totalMargin = toSafeNumber(
                calculateActualMargin(Number(totalAmount), Number(leverage) || 1)?.actualMargin,
            )
        }

        let longLiquidationPrice = openPrice * (1 - (totalMargin - maintainMargin) / openValue)
        let shortLiquidationPrice = openPrice * (1 + (totalMargin - maintainMargin) / openValue)

        if (
            !Number.isFinite(longLiquidationPrice) ||
            Number.isNaN(longLiquidationPrice) ||
            longLiquidationPrice <= 0
        ) {
            longLiquidationPrice = 0
        }

        if (
            !Number.isFinite(shortLiquidationPrice) ||
            Number.isNaN(shortLiquidationPrice) ||
            shortLiquidationPrice <= 0
        ) {
            shortLiquidationPrice = 0
        }

        return {
            longPrice:
                longLiquidationPrice > 0 ? `${formatAmount(longLiquidationPrice, 2)} USDT` : '--',
            shortPrice:
                shortLiquidationPrice > 0 ? `${formatAmount(shortLiquidationPrice, 2)} USDT` : '--',
        }
    }, [availableBalance, effectivePrice, form?.marginMode, holdMarginRate, leverage, totalAmount])

    // “最大”展示跟随当前输入单位变化：
    // - USDT 模式展示最大可开金额
    // - 数量模式展示最大可开数量
    const maxDisplayText = useMemo(() => {
        if (form?.quantityUnit === 'USDT') {
            return `${formatAmount(maxOpenAmount, AMOUNT_PRECISION)} USDT`
        }

        return `${formatPlain(maxOpenQuantity, quantityPrecision)} ${form?.quantityUnit || ''}`.trim()
    }, [form?.quantityUnit, maxOpenAmount, maxOpenQuantity, quantityPrecision])

    // 与 UI 展示一致的两位小数保证金，用于强平价等“跟展示走”的判断。
    const displayRequiredMargin = useMemo(
        () => toDisplayAmount(requiredMargin, 2),
        [requiredMargin],
    )

    // 保证金展示统一为 USDT，走截断（不四舍五入），与可用余额口径一致。
    const marginDisplayText = useMemo(
        () => `${formatNumberWithCommasFixed2(requiredMargin, '0.00', 2)} USDT`,
        [requiredMargin],
    )

    return {
        effectivePrice,
        maxOpenAmount,
        maxOpenQuantity,
        totalAmount,
        requiredMargin,
        displayRequiredMargin,
        maxDisplayText,
        marginDisplayText,
        liquidationPrices,
        shouldShowLiquidation: displayRequiredMargin > 0,
    }
}
