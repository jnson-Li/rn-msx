import { useCallback, useEffect, useMemo, useState } from 'react'

import { EMPTY_TRADE_SYMBOL, TRADE_MODES, getTradeModeConfig } from '../constants/tradeModes'

function createInitialSymbols(initialMode, initialSymbol, defaultSymbolsByMode) {
    return TRADE_MODES.reduce(
        (acc, modeConfig) => {
            if (acc[modeConfig.key] === undefined) {
                acc[modeConfig.key] =
                    defaultSymbolsByMode?.[modeConfig.key] ||
                    modeConfig.defaultSymbol ||
                    EMPTY_TRADE_SYMBOL
            }
            return acc
        },
        {
            [initialMode]:
                initialSymbol ||
                defaultSymbolsByMode?.[initialMode] ||
                getTradeModeConfig(initialMode).defaultSymbol ||
                EMPTY_TRADE_SYMBOL,
        },
    )
}

export function useTradePageSymbol({ mode, initialSymbol, defaultSymbolsByMode }) {
    const [symbolsByMode, setSymbolsByMode] = useState(() =>
        createInitialSymbols(mode, initialSymbol, defaultSymbolsByMode),
    )

    useEffect(() => {
        if (!defaultSymbolsByMode) return

        setSymbolsByMode((prev) => {
            let changed = false
            const next = { ...prev }

            TRADE_MODES.forEach((modeConfig) => {
                const nextDefaultSymbol = defaultSymbolsByMode?.[modeConfig.key]
                if (!next[modeConfig.key] && nextDefaultSymbol) {
                    next[modeConfig.key] = nextDefaultSymbol
                    changed = true
                }
            })

            return changed ? next : prev
        })
    }, [defaultSymbolsByMode])

    const modeConfig = getTradeModeConfig(mode)
    const symbol =
        // 固定交易对的模式（如数字货币现货仅 MSX）永远使用该值，
        // 不受市场列表默认值 / 本地缓存 / 路由参数影响
        modeConfig.fixedSymbol ||
        symbolsByMode[mode] ||
        defaultSymbolsByMode?.[mode] ||
        modeConfig.defaultSymbol ||
        EMPTY_TRADE_SYMBOL

    const setSymbolForMode = useCallback((targetMode, nextSymbol) => {
        if (!targetMode || !nextSymbol) return
        setSymbolsByMode((prev) => ({
            ...prev,
            [targetMode]: nextSymbol,
        }))
    }, [])

    const setSymbol = useCallback(
        (nextSymbol) => {
            if (!nextSymbol) return
            setSymbolForMode(mode, nextSymbol)
        },
        [mode, setSymbolForMode],
    )

    return useMemo(
        () => ({
            symbol,
            setSymbol,
            setSymbolForMode,
            symbolsByMode,
        }),
        [symbol, setSymbol, setSymbolForMode, symbolsByMode],
    )
}
