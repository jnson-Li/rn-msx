import { formatMarketCryptoSpotBaseSymbol } from '@/utils/marketCryptoSpotSymbol'

export const CHINESE_NAME_MAX_WIDTH = 7

const getCharacterDisplayWidth = (character: string) => {
    const codePoint = character.codePointAt(0) ?? 0

    if (
        (codePoint >= 0x1100 && codePoint <= 0x11ff) ||
        (codePoint >= 0x2e80 && codePoint <= 0xa4cf) ||
        (codePoint >= 0xac00 && codePoint <= 0xd7a3) ||
        (codePoint >= 0xf900 && codePoint <= 0xfaff) ||
        (codePoint >= 0xfe10 && codePoint <= 0xfe19) ||
        (codePoint >= 0xfe30 && codePoint <= 0xfe6f) ||
        (codePoint >= 0xff00 && codePoint <= 0xff60) ||
        (codePoint >= 0xffe0 && codePoint <= 0xffe6)
    ) {
        return 1
    }

    return 0.5
}

export const truncateByChineseCharacterWidth = (
    value: string | null | undefined,
    maxWidth = CHINESE_NAME_MAX_WIDTH,
) => {
    if (!value) return value

    let width = 0
    let result = ''

    for (const character of Array.from(value)) {
        const nextWidth = width + getCharacterDisplayWidth(character)

        if (nextWidth > maxWidth) {
            return `${result}...`
        }

        width = nextWidth
        result += character
    }

    return value
}

export const formatRwaFuturesDisplaySymbol = (symbol: string | null | undefined) => {
    const normalized = String(symbol ?? '')
        .replace(/\.M$/i, '')
        .trim()
    if (!normalized) return ''
    if (/USDT$/i.test(normalized)) return normalized
    return `${normalized}USDT`
}

export const isZhLanguage = (language: string) => language === 'zh' || language.startsWith('zh-')

export type MarketRowSymbolItem = {
    symbol?: string
    name?: string
    nameZh?: string
    name_zh?: string
    product?: number
    favoriteType?: number
    type?: number
}

export const getItemProduct = (item: MarketRowSymbolItem) =>
    Number(item?.product ?? item?.favoriteType ?? item?.type ?? 0)

export const getMarketRowPrimarySymbol = (
    item: MarketRowSymbolItem,
    activeCategoryKey?: string,
) => {
    const product = getItemProduct(item)
    const symbol = String(item.symbol ?? '')

    if (product === 1) {
        const base =
            activeCategoryKey === 'crypto'
                ? formatMarketCryptoSpotBaseSymbol(symbol)
                : symbol.replace(/\.M$/i, '').trim()
        return `${base}.M`
    }

    if (product === 2) {
        return formatRwaFuturesDisplaySymbol(symbol)
    }

    if (product === 5) {
        return formatMarketCryptoSpotBaseSymbol(symbol) || symbol
    }

    if (product === 3) {
        if (activeCategoryKey === 'crypto') {
            return formatMarketCryptoSpotBaseSymbol(symbol)
        }
        return symbol.replace(/\.M$/i, '').trim() || symbol
    }

    if (activeCategoryKey === 'crypto') {
        return formatMarketCryptoSpotBaseSymbol(symbol)
    }

    return symbol
}

export const getMarketRowSubtitle = (item: MarketRowSymbolItem, language: string) => {
    if (isZhLanguage(language)) {
        return truncateByChineseCharacterWidth(item.nameZh ? item.nameZh : item.name) || ''
    }
    return item.name || ''
}

export const shouldShowMarketRowUsdtSuffix = (
    item: MarketRowSymbolItem,
    activeCategoryKey?: string,
) => {
    // 数字货币现货：搜索/行情 crypto 分区接口常不带 product，按分区展示 / USDT
    if (activeCategoryKey === 'crypto') return true
    const product = getItemProduct(item)
    if (product === 1) return true
    if (product === 5) return true
    return false
}

export const shouldShowMarketRowPerpetualTag = (
    item: MarketRowSymbolItem,
    activeCategoryKey?: string,
) => {
    const product = getItemProduct(item)

    // 币币合约 Tab：product=3 显示永续（对齐改前 MarketList 特例）
    if (activeCategoryKey === 'crypto_futures') {
        return product === 3
    }
    // RWA 合约 Tab：整页是合约，不重复打标
    if (activeCategoryKey === 'rwa_futures') {
        return false
    }

    if (product === 2) return true
    if (product === 3 && activeCategoryKey !== 'crypto') return true
    return false
}

export const usesMarketRowStackedSymbolLayout = (
    item: MarketRowSymbolItem,
    activeCategoryKey?: string,
) => {
    if (activeCategoryKey === 'crypto') return true
    const product = getItemProduct(item)
    // product=3 必须走堆叠行：永续标签只画在该分支里（见 MarketList / 搜索行）
    return product === 1 || product === 2 || product === 3 || product === 5
}
