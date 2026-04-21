import { useCallback, useMemo, useState } from 'react'

import { TRADE_MODES, getTradeModeConfig } from '../constants/tradeModes'

function createInitialSymbols(initialMode, initialSymbol) {
    return TRADE_MODES.reduce(
        (acc, modeConfig) => {
            if (acc[modeConfig.key] === undefined) {
                // 已有值就不覆盖
                acc[modeConfig.key] = modeConfig.defaultSymbol
            }
            return acc
        },
        {
            [initialMode]: initialSymbol || getTradeModeConfig(initialMode).defaultSymbol,
        },
    )
}

export function useTradePageSymbol({ mode, initialSymbol }) {
    const [symbolsByMode, setSymbolsByMode] = useState(() =>
        createInitialSymbols(mode, initialSymbol),
    )

    const symbol = symbolsByMode[mode] || getTradeModeConfig(mode).defaultSymbol

    const setSymbol = useCallback(
        (nextSymbol) => {
            if (!nextSymbol) return
            setSymbolsByMode((prev) => ({
                ...prev,
                [mode]: nextSymbol,
            }))
        },
        [mode],
    )

    return useMemo(
        () => ({
            symbol,
            setSymbol,
            symbolsByMode,
        }),
        [symbol, setSymbol, symbolsByMode],
    )
}
