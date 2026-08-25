import {
    CRYPTO_SPOT_PRODUCT,
    formatMarketCryptoSpotBaseSymbol,
} from '@/utils/marketCryptoSpotSymbol'
import { buildContractDetailsRouteParams } from '@/features/trade/shared/utils/contractDetailsRoute'

/** 币币合约 product，与 market_board `product=3` 一致 */
export const CRYPTO_CONTRACT_PRODUCT = 3

export const CRYPTO_DIGITAL_NAV_TYPE = {
    NONE: 'none',
    CONTRACT_DETAILS: 'contractDetails',
    CRYPTO_SPOT_DETAILS: 'cryptoSpotDetails',
    TRADE: 'trade',
}

function getItemProduct(item) {
    return Number(item?.product ?? item?.favoriteType ?? item?.type)
}

/** 列表行自身的 category（不是行情/弹窗二级 Tab） */
export function getItemBoardCategory(item) {
    return String(item?.category ?? item?.productType ?? '').trim()
}

/**
 * 进入「数字货币 ContractDetails 分流」的行：
 * - category=crypto（可能是 product=5 现货或 product=3 合约）
 * - 或 product=3
 */
export function isItemCryptoContractCategory(item) {
    if (getItemProduct(item) === CRYPTO_CONTRACT_PRODUCT) return true
    return getItemBoardCategory(item) === 'crypto'
}

/** category=crypto_spot 或 product=5（不含已走上方 crypto 板分流的行时由 resolve 顺序保证） */
export function isItemCryptoSpotCategory(item) {
    if (getItemProduct(item) === CRYPTO_SPOT_PRODUCT) return true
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
 * 数字货币列表点击去向：
 * - category=crypto：按 product 组参分流（此处是关键）
 *   - product=5 → ContractDetails + 现货参数（cryptoSpot / crypto）
 *   - product=3 → ContractDetails + 合约参数（cryptoContract / crypto_futures）
 * - category=crypto_spot / 其它 product=5 → CryptoSpotChartDetails（可交易 + allowTrade → trade）
 * - 其它 → none
 */
export function resolveCryptoDigitalItemNav(item, { allowTrade = false } = {}) {
    if (!item) return { type: CRYPTO_DIGITAL_NAV_TYPE.NONE }

    const product = getItemProduct(item)
    const board = getItemBoardCategory(item)

    // category=crypto（或明确 product=3）：在组参处按 product 分流
    if (board === 'crypto' || product === CRYPTO_CONTRACT_PRODUCT) {
        const baseSymbol = getCryptoDigitalBaseSymbol(item)

        // product=5：才带现货详情参数
        if (product === CRYPTO_SPOT_PRODUCT) {
            const symbol = baseSymbol
            if (allowTrade && isCryptoSpotTradable(item)) {
                return { type: CRYPTO_DIGITAL_NAV_TYPE.TRADE, symbol, item }
            }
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

        // product=3：带合约详情参数
        return {
            type: CRYPTO_DIGITAL_NAV_TYPE.CONTRACT_DETAILS,
            route: 'ContractDetails',
            params: buildContractDetailsRouteParams({
                ...item,
                symbol: `${baseSymbol}USDT`,
                selectionMode: 'cryptoContract',
                marketCategoryKey: 'crypto_futures',
            }),
        }
    }

    // category=crypto_spot 等：真现货 K 线页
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
