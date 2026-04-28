import { useMemo } from 'react'

import { calculatePositionPnL } from '@/views/contract/utils'

export function useContractPortfolioRealtime({ positions = [], markPricesMap = {} }) {
    const displayPositions = useMemo(
        () => (positions || []).map((item) => calculatePositionPnL(item, markPricesMap)),
        [markPricesMap, positions],
    )

    return {
        displayPositions,
    }
}
