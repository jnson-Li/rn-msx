import { formatMarketCryptoSpotBaseSymbol } from '@/utils/marketCryptoSpotSymbol'
import { buildContractDetailsRouteParams } from '@/features/trade/shared/utils/contractDetailsRoute'

/**
 * 搜索专用跳转（与行情 cryptoDigitalItemNav 独立，不按 product 分流）。
 *
 * 分区 section（搜索结果 key）：
 * - rwa      → RWA 现货详情
 * - contract → 合约详情
 * - crypto   → 数字货币；再按行内 category 区分：
 *              - crypto_spot → CryptoSpotChartDetails
 *              - crypto / 缺省 → ContractDetails 现货布局
 */

function getSearchBoardCategory(item) {
    return String(item?.category ?? item?.productType ?? '').trim()
}

function getSearchBaseSymbol(item) {
    const raw = String(item?.symbol ?? '').trim()
    return formatMarketCryptoSpotBaseSymbol(raw) || raw
}

function resolveContractSymbol(item) {
    const raw = String(item?.symbol ?? '').trim()
    if (/USDT$/i.test(raw)) return raw
    const base = getSearchBaseSymbol(item)
    const quote = String(item?.sub_symbol || item?.quoteSymbol || 'USDT')
        .replace('/', '')
        .trim()
    return `${base}${quote || 'USDT'}`
}

/** @returns {boolean} 是否已处理跳转 */
export function navigateSearchTradingItem(nav, item, section) {
    if (!nav || !item) return false

    const sectionKey = String(section || '').trim()

    if (sectionKey === 'rwa') {
        nav.navigate('Stonks100ChartDetailsV2', {
            ...item,
            symbol: String(item.symbol || '').replace(/\.M$/i, ''),
        })
        return true
    }

    if (sectionKey === 'contract') {
        const isRwaContract =
            Number(item?.product ?? item?.favoriteType ?? item?.type ?? item?.coType) === 2 ||
            Number(item?.type) === 1 ||
            Number(item?.coType) === 1 ||
            /\.M$/i.test(String(item?.symbol ?? ''))

        nav.navigate(
            'ContractDetails',
            buildContractDetailsRouteParams({
                ...item,
                symbol: isRwaContract
                    ? String(item.symbol || '').replace(/\.M$/i, '')
                    : resolveContractSymbol(item),
                selectionMode: isRwaContract ? 'rwaContract' : 'cryptoContract',
                marketCategoryKey: isRwaContract ? 'rwa_futures' : 'crypto_futures',
                product: Number(item?.product ?? item?.favoriteType) || (isRwaContract ? 2 : 3),
            }),
        )
        return true
    }

    if (sectionKey === 'crypto') {
        const board = getSearchBoardCategory(item)
        const baseSymbol = getSearchBaseSymbol(item)

        // 行内 category=crypto_spot → 现货 K 线详情
        if (board === 'crypto_spot') {
            nav.navigate('CryptoSpotChartDetails', {
                ...item,
                symbol: baseSymbol,
            })
            return true
        }

        // 行内 category=crypto 或未标 → 数字货币现货向（ContractDetails 现货布局）
        nav.navigate(
            'ContractDetails',
            buildContractDetailsRouteParams({
                ...item,
                symbol: `${baseSymbol}USDT`,
                selectionMode: 'cryptoSpot',
                marketCategoryKey: 'crypto',
                product: Number(item?.product ?? item?.favoriteType ?? 5) || 5,
            }),
        )
        return true
    }

    return false
}
