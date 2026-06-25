/**
 * 合约 WS v2 白名单工具：解析 order-book-list 接口返回的数据，
 * 提供 symbol 归一化、depthLevel 解析以及白名单 -> 配置的标准化。
 *
 * 接口：POST /api/v1/futures/stock/product/order-book-list
 * 列表里的 symbol 表示该标的已迁移到新合约 WS v2，并附带订单簿档位与精度配置。
 */

/** 归一化 symbol：大写并去掉非字母数字字符，便于跨形态匹配（如 "op" / "OPUSDT" / "OP-USDT"）。 */
export function normalizeWhitelistSymbol(value) {
    return String(value || '')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
}

/**
 * 解析 depthLevel 字段。
 * 后端下发形如 '{"depth_level":[0.0001,0.001,0.01]}' 的 JSON 字符串。
 * 返回升序数字数组；解析失败返回空数组。
 */
export function parseDepthLevels(depthLevel) {
    if (Array.isArray(depthLevel)) {
        return depthLevel.map(Number).filter((n) => Number.isFinite(n))
    }
    if (typeof depthLevel !== 'string' || !depthLevel.trim()) return []

    try {
        const parsed = JSON.parse(depthLevel)
        const list = parsed?.depth_level
        if (!Array.isArray(list)) return []
        return list.map(Number).filter((n) => Number.isFinite(n))
    } catch (_) {
        return []
    }
}

/** 把单条接口数据标准化成内部配置结构。 */
export function normalizeWhitelistItem(item) {
    if (!item || !item.symbol) return null

    return {
        symbol: item.symbol,
        name: item.name ?? '',
        nameZh: item.nameZh ?? '',
        type: item.type ?? null,
        depthLevels: parseDepthLevels(item.depthLevel),
        pricePrecision: item.pricePrecision ?? null,
        volPrecision: item.volPrecision ?? null,
    }
}

/**
 * 把接口列表标准化成 { 归一化symbol: 配置 } 映射，便于 O(1) 查询。
 */
export function buildWhitelistConfigMap(list) {
    const map = {}
    if (!Array.isArray(list)) return map

    list.forEach((item) => {
        const normalized = normalizeWhitelistItem(item)
        if (!normalized) return
        const key = normalizeWhitelistSymbol(normalized.symbol)
        if (!key) return
        map[key] = normalized
    })

    return map
}

/**
 * 从配置映射里查 symbol 对应的 v2 配置。
 * 先精确匹配归一化 symbol；不命中再尝试补 USDT 后缀（兼容页面 symbol 不带计价币的情况）。
 */
export function lookupWhitelistConfig(configBySymbol, symbol) {
    if (!configBySymbol || !symbol) return null

    const key = normalizeWhitelistSymbol(symbol)
    if (!key) return null

    if (configBySymbol[key]) return configBySymbol[key]

    const withUsdt = `${key}USDT`
    if (configBySymbol[withUsdt]) return configBySymbol[withUsdt]

    return null
}
