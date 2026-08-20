import { t } from 'i18next'
import {
    CRYPTO_SPOT_PRODUCT,
    formatMarketCryptoSpotBaseSymbol,
} from '@/utils/marketCryptoSpotSymbol'

// 一级标签配置
export const CONTRACT_PICKER_PRIMARY_TABS = [
    { key: 'favorites', labelKey: 'swaptrade_market_item_favorites' },
    { key: 'spot', labelKey: 'dela_spot' },
    { key: 'futures', labelKey: 'trade_chart_function_filter_options_futures' },
]

// 二级标签配置
const CATEGORY_CONFIG_BY_PRIMARY_TAB = {
    favorites: [
        { key: 'all', labelKey: 'commonall_column_tab_all' },
        { key: 'rwa', labelKey: 'market_category_rwa' },
        { key: 'crypto', labelKey: 'stonks_cryptocurrency' },
        { key: 'rwa_futures', labelKey: 'market_category_rwa_futures' },
        { key: 'crypto_futures', labelKey: 'market_category_crypto_futures' },
    ],
    spot: [
        { key: 'rwa', labelKey: 'market_category_rwa' },
        { key: 'crypto', labelKey: 'stonks_cryptocurrency' },
    ],
    futures: [
        { key: 'rwa_futures', labelKey: 'market_category_rwa' },
        { key: 'crypto_futures', labelKey: 'stonks_cryptocurrency' },
    ],
}
// RWA 三级标签配置
const RWA_TAGS = [
    { key: 'ALL', labelKey: 'commonall_column_tab_all' },
    { key: 'ETF', labelKey: 'stonks_us_tag_etf' },
    { key: 'CCS', labelKey: 'stonks_us_tag_ccs' },
    { key: 'Pharmaceuticals', labelKey: 'stonks_us_tag_pharmaceuticals' },
    { key: 'Semiconductors', labelKey: 'stonks_us_tag_semiconductors' },
    { key: 'Crypto', labelKey: 'stonks_us_tag_crypto' },
    { key: 'Consumer', labelKey: 'stonks_us_tag_consumer' },
    { key: 'Gaming', labelKey: 'stonks_us_tag_gaming' },
    { key: 'AI', labelKey: 'stonks_us_tag_ai' },
    { key: 'Technology', labelKey: 'stonks_us_tag_technology' },
    { key: 'Commodities', labelKey: 'stonks_us_tag_commodities' },
    { key: 'Energy', labelKey: 'stonks_us_tag_energy' },
    { key: 'Aviation', labelKey: 'stonks_us_tag_aviation' },
    { key: 'Finance', labelKey: 'stonks_us_tag_finance' },
]

// 数字货币(Crypto) 三级标签配置
const CRYPTO_TAGS = [
    { key: 'ALL', labelKey: 'commonall_column_tab_all' },
    { key: 'Solana', label: 'Solana' },
    { key: 'RWA', label: 'RWA' },
    { key: 'MEME', label: 'MEME' },
    { key: 'Layer1', label: 'Layer1' },
    { key: 'Layer2', label: 'Layer2' },
    { key: 'Defi', label: 'Defi' },
]

// 根据二级标签配置三级标签
const TAG_CONFIG_BY_CATEGORY = {
    rwa: RWA_TAGS,
    rwa_futures: RWA_TAGS,
    crypto: CRYPTO_TAGS,
    crypto_futures: CRYPTO_TAGS,
}

function localizeItems(items) {
    return items.map((item) => ({
        key: item.key,
        label: item.label ?? t(item.labelKey),
    }))
}

// 初始化 primaryTabs 一级标签
export function getContractPickerPrimaryTabs() {
    return localizeItems(CONTRACT_PICKER_PRIMARY_TABS)
}

// 初始化 categories 二级标签 合规隐藏RWA rwa合约
export function getContractPickerCategories(primaryTab, hideRwaForRegion = false) {
    const items = CATEGORY_CONFIG_BY_PRIMARY_TAB[primaryTab] ?? []

    return localizeItems(
        items.filter((item) => {
            if (!hideRwaForRegion) return true
            return item.key !== 'rwa' && item.key !== 'rwa_futures'
        }),
    )
}

// 根据二级标签  返回三级标签
export function getContractPickerTags(category) {
    return localizeItems(TAG_CONFIG_BY_CATEGORY[category] ?? [])
}

// 默认选中第一个二级标签
export function getDefaultCategory(primaryTab, hideRwaForRegion = false) {
    return getContractPickerCategories(primaryTab, hideRwaForRegion)[0]?.key ?? ''
}

/** 现货 / 自选下的「数字货币」→ 交易页数字货币 Tab（cryptoSpot） */
export function isCryptoSpotPickerCategory(category) {
    return category === 'crypto'
}

export function isCryptoSpotPickerItem(item, category) {
    const product = Number(item?.product ?? item?.favoriteType ?? item?.type)
    return product === CRYPTO_SPOT_PRODUCT || isCryptoSpotPickerCategory(category)
}

export function resolveContractPickerSelectionMeta(item, primaryTab, category) {
    const product = Number(item?.product ?? item?.favoriteType ?? item?.type)
    const rawSymbol = String(item?.symbol ?? '')

    if (product === 1 || category === 'rwa') {
        return {
            sourceTabKey: primaryTab,
            selectionMode: 'spot',
            symbol: rawSymbol.replace(/\.M$/i, ''),
            rawSymbol,
        }
    }

    if (product === 2 || category === 'rwa_futures') {
        return {
            sourceTabKey: primaryTab,
            selectionMode: 'rwaContract',
            symbol: rawSymbol,
            rawSymbol,
        }
    }

    if (isCryptoSpotPickerItem(item, category)) {
        return {
            sourceTabKey: primaryTab,
            selectionMode: 'cryptoSpot',
            symbol: formatMarketCryptoSpotBaseSymbol(rawSymbol) || rawSymbol.trim(),
            rawSymbol,
        }
    }

    return {
        sourceTabKey: primaryTab,
        selectionMode: 'cryptoContract',
        symbol: rawSymbol,
        rawSymbol,
    }
}
