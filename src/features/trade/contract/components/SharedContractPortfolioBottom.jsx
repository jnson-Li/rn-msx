import React, { useMemo, memo } from 'react'

import ContractPortfolioSection from '@/features/trade/contract/components/ContractPortfolioSection'
import { useContractAccountState } from '@/features/trade/contract/hooks/useContractAccountState'
import { useContractPortfolioRealtime } from '@/features/trade/contract/hooks/useContractPortfolioRealtime'
import { useContractPortfolioState } from '@/features/trade/contract/hooks/useContractPortfolioState'
import { getContractQuantityUnit } from '@/features/trade/contract/utils/quantityUnit'
import {
    useTradeContractQuantityUnit,
    useTradeMarkPricesRealtime,
} from '@/features/trade/shared/context/TradeRealtimeContext'

// 合约交易底部「持仓 / 当前委托」，RWA 与币本位共用一处，由交易页 bottomArea 渲染。
function SharedContractPortfolioBottom({ mode, symbol }) {
    const { markPricesMap } = useTradeMarkPricesRealtime()
    const { contractOrderQuantityUnit = 'USDT' } = useTradeContractQuantityUnit()
    const contractType = mode === 'rwaContract' ? 1 : 3
    const quantityUnit = getContractQuantityUnit(
        mode === 'rwaContract' ? 'rwaContract' : 'cryptoContract',
        symbol,
    )
    // RWA 展示 xxxUSDT；币本位沿用 symbol，与上层下单区一致。
    const displaySymbol = mode === 'rwaContract' ? (symbol ? `${symbol}USDT` : undefined) : symbol

    const accountState = useContractAccountState({ symbol, contractType })
    const portfolio = useContractPortfolioState()
    const portfolioRealtime = useContractPortfolioRealtime({
        positions: accountState.positions,
        markPricesMap,
    })

    // 合并本地委托状态与账户持仓、实时展示用仓位。
    const portfolioProps = useMemo(
        () => ({
            ...portfolio,
            positions: accountState.positions,
            displayPositions: portfolioRealtime.displayPositions,
            onPositionRefresh: accountState.refresh,
        }),
        [
            portfolio,
            accountState.positions,
            accountState.refresh,
            portfolioRealtime.displayPositions,
        ],
    )

    return (
        <ContractPortfolioSection
            portfolio={portfolioProps}
            quantityUnit={quantityUnit}
            orderFormQuantityUnit={contractOrderQuantityUnit}
            displaySymbol={displaySymbol}
            availableBalance={accountState.availableBalance}
            balance={accountState.balance}
        />
    )
}

export default memo(SharedContractPortfolioBottom)
