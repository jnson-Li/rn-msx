/**
 * 交易模式与路由联动
 */
import { DEFAULT_TRADE_MODE, getTradeModeConfig } from '../constants/tradeModes'

export function useTradeModeRoute(route) {
    const params = route?.params || {}

    const mode = params.mode || DEFAULT_TRADE_MODE.key
    const modeConfig = getTradeModeConfig(mode)
    const symbol = params.symbol || modeConfig.defaultSymbol

    return {
        mode: modeConfig.key,
        symbol,
        modeConfig,
        params,
    }
}
