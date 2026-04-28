import { useMemo } from 'react'

import { calculatePositionPnL } from '@/views/contract/utils'

export function useContractPortfolioRealtime({ positions = [], markPricesMap = {} }) {
    // 只提取当前持仓涉及的标记价格，拼成字符串作为依赖
    // 避免 markPricesMap 整体引用变化（其他 symbol 价格更新）导致全量重算
    const relevantPricesKey = (positions || [])
        .map((p) => `${p.symbol}:${markPricesMap[p.symbol] ?? ''}`)
        .join('|')

    const displayPositions = useMemo(
        () => (positions || []).map((item) => calculatePositionPnL(item, markPricesMap)),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [relevantPricesKey, positions],
    )

    return {
        displayPositions,
    }
}
