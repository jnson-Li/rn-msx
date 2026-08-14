import { StackActions } from '@react-navigation/native'
import { isCryptoSpotChartStockType } from '@/features/trade/shared/constants/tradeModes'

const STONKS100_CHART_ROUTE = 'Stonks100ChartDetailsV2'
const CRYPTO_SPOT_CHART_ROUTE = 'CryptoSpotChartDetails'

/**
 * RWA 现货 K 线页（Stonks100ChartDetailsV2）导航参数
 * 资产里 USDT/USD 不跳转（由调用方判断，此处仅做 symbol 归一化）
 */
export const normalizeRwaChartSymbol = (symbol) => {
    if (symbol == null || symbol === '') return ''
    return String(symbol).trim().replace(/\.M$/i, '')
}

/** 是否可打开对应标的 K 线（稳定币、空 symbol 除外） */
export const canNavigateRwaSpotChart = (symbol) => {
    const base = normalizeRwaChartSymbol(symbol)
    if (!base) return false
    if (base === 'USDT' || base === 'USD') return false
    return true
}

/** 从 RWA 列表缓存里按 symbol 查找条目（用于切换标的时的即时预览） */
export const findRwaStockInList = (list, symbol) => {
    const target = normalizeRwaChartSymbol(symbol)
    if (!target || !Array.isArray(list)) return null
    return list.find((item) => normalizeRwaChartSymbol(item?.symbol) === target) ?? null
}

/** 构建 navigate('Stonks100ChartDetailsV2', payload) 的 params */
export const buildStonks100ChartNavParams = (item) => {
    if (!item || !canNavigateRwaSpotChart(item.symbol)) return null
    const symbol = normalizeRwaChartSymbol(item.symbol)
    const payload = { symbol }
    if (item.icon) payload.icon = item.icon
    if (item.name_zh) payload.name_zh = item.name_zh
    if (item.name) payload.name = item.name
    if (item.price != null) payload.price = item.price
    return payload
}

const resolveSpotChartRoute = (item) => {
    if (isCryptoSpotChartStockType(item?.stockType)) return CRYPTO_SPOT_CHART_ROUTE
    // 消息/公告等入口可能只带 symbol；未带 stockType 时 MSX 仍走数字货币 K 线
    if (item?.stockType == null || item?.stockType === '') {
        if (normalizeRwaChartSymbol(item?.symbol).toUpperCase() === 'MSX') {
            return CRYPTO_SPOT_CHART_ROUTE
        }
    }
    return STONKS100_CHART_ROUTE
}

export const navigateToStonks100Chart = (navigation, item, options = {}) => {
    const params = buildStonks100ChartNavParams(item)
    if (!params) return
    const navigationMode = options?.mode || 'replace'
    const targetRoute = resolveSpotChartRoute(item)

    if (navigationMode === 'navigate') {
        navigation.navigate(targetRoute, params)
        return
    }

    // 如果栈里已经存在 K 线页，先把它上面的页面都 pop 掉再替换成新标的，
    // 保证栈里始终只有一个 K 线页，避免返回时回到旧标的的 K 线页
    if (typeof navigation?.getState === 'function' && typeof navigation?.dispatch === 'function') {
        const state = navigation.getState()
        const routes = state?.routes || []
        const existingIndex = routes.findIndex((r) => r?.name === targetRoute)
        if (existingIndex !== -1) {
            const popCount = routes.length - 1 - existingIndex
            if (popCount > 0) {
                navigation.dispatch(StackActions.pop(popCount))
            }
            navigation.dispatch(StackActions.replace(targetRoute, params))
            return
        }
    }

    // 栈里没有 K 线页时，直接替换当前页，避免连续点击把页面栈越堆越深
    if (typeof navigation?.dispatch === 'function') {
        navigation.dispatch(StackActions.replace(targetRoute, params))
        return
    }
    navigation.navigate(targetRoute, params)
}
