import { StackActions } from '@react-navigation/native'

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

export const navigateToStonks100Chart = (navigation, item) => {
    const params = buildStonks100ChartNavParams(item)
    if (!params) return
    // 避免连续点击把页面栈越堆越深：优先替换当前页
    if (typeof navigation?.dispatch === 'function') {
        navigation.dispatch(StackActions.replace('Stonks100ChartDetailsV2', params))
        return
    }
    navigation.navigate('Stonks100ChartDetailsV2', params)
}
