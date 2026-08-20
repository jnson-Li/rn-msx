import { formatMarketCryptoSpotBaseSymbol } from '@/utils/marketCryptoSpotSymbol'
import { buildContractDetailsRouteParams } from '@/features/trade/shared/utils/contractDetailsRoute'

export const CRYPTO_DIGITAL_NAV_TYPE = {
    NONE: 'none',
    CONTRACT_DETAILS: 'contractDetails',
    CRYPTO_SPOT_DETAILS: 'cryptoSpotDetails',
    TRADE: 'trade',
}

/** 列表行自身的 category（不是行情/弹窗二级 Tab） */
export function getItemBoardCategory(item) {
    return String(item?.category ?? item?.productType ?? '').trim()
}

/** 接口 category=crypto → 进合约详情 */
export function isItemCryptoContractCategory(item) {
    return getItemBoardCategory(item) === 'crypto'
}

/** 接口 category=crypto_spot → 看 tradeStatus */
export function isItemCryptoSpotCategory(item) {
    return getItemBoardCategory(item) === 'crypto_spot'
}

/** 数字货币现货：仅 tradeStatus === 1 可在交易页下单 */
export function isCryptoSpotTradable(item) {
    return Number(item?.tradeStatus ?? item?.trade_status) === 1
}

export function getCryptoDigitalBaseSymbol(item) {
    const raw = String(item?.symbol ?? '').trim()
    return formatMarketCryptoSpotBaseSymbol(raw) || raw
}

/**
 * 现货数字货币列表点击去向：
 * - category=crypto → ContractDetails
 * - category=crypto_spot + 可交易 + allowTrade → trade
 * - category=crypto_spot → CryptoSpotChartDetails
 * - 其它 → none（点击无反应）
 */
export function resolveCryptoDigitalItemNav(item, { allowTrade = false } = {}) {
    if (!item) return { type: CRYPTO_DIGITAL_NAV_TYPE.NONE }

    if (isItemCryptoContractCategory(item)) {
        const baseSymbol = getCryptoDigitalBaseSymbol(item)
        return {
            type: CRYPTO_DIGITAL_NAV_TYPE.CONTRACT_DETAILS,
            route: 'ContractDetails',
            params: buildContractDetailsRouteParams({
                ...item,
                symbol: `${baseSymbol}USDT`,
                selectionMode: 'cryptoSpot',
                marketCategoryKey: 'crypto',
            }),
        }
    }

    if (!isItemCryptoSpotCategory(item)) {
        return { type: CRYPTO_DIGITAL_NAV_TYPE.NONE }
    }

    const symbol = getCryptoDigitalBaseSymbol(item)
    if (allowTrade && isCryptoSpotTradable(item)) {
        return { type: CRYPTO_DIGITAL_NAV_TYPE.TRADE, symbol, item }
    }

    return {
        type: CRYPTO_DIGITAL_NAV_TYPE.CRYPTO_SPOT_DETAILS,
        route: 'CryptoSpotChartDetails',
        params: { ...item, symbol },
    }
}

/** @returns {boolean} 已处理跳转/交易；false 表示点击应无反应 */
export function navigateCryptoDigitalItem(nav, item, { allowTrade = false, onTrade } = {}) {
    const dest = resolveCryptoDigitalItemNav(item, { allowTrade })

    if (dest.type === CRYPTO_DIGITAL_NAV_TYPE.NONE) return false

    if (dest.type === CRYPTO_DIGITAL_NAV_TYPE.TRADE) {
        onTrade?.(dest.symbol, dest.item)
        return true
    }

    nav?.navigate?.(dest.route, dest.params)
    return true
}
