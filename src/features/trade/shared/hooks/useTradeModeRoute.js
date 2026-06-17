/**
 * 交易模式与路由联动
 */
import { DEFAULT_TRADE_MODE, EMPTY_TRADE_SYMBOL, getTradeModeConfig } from '../constants/tradeModes'

export function useTradeModeRoute(route) {
    const params = route?.params || {}

    const mode = params.mode || DEFAULT_TRADE_MODE.key
    const modeConfig = getTradeModeConfig(mode)
    const symbol = params.symbol || EMPTY_TRADE_SYMBOL

    return {
        mode: modeConfig.key,
        symbol,
        modeConfig,
        params,
    }
}
