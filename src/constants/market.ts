import type { MarketCategoryItem, MarketScene, MainTabKey } from '@/types/market'

// --- REGION-RWA-FILTER begin（回退：删至此块含 end 行）---
/** 美国等地区需隐藏的品类 key（与 LOCAL_CATEGORY_CONFIG 中 key 一致） */
export const REGION_HIDDEN_RWA_KEYS = new Set(['rwa', 'rwa_futures'])

export function shouldHideRwaMarketCategoriesForRegion(countryCode: string | undefined | null) {
    return countryCode != null && String(countryCode).toUpperCase() === 'US'
}

/** 按地区过滤单列表（配置仍集中在 LOCAL_CATEGORY_CONFIG_BY_SCENE，由调用方传入 countryCode） */
export function filterMarketCategoryItemsByRegion<T extends { key: string }>(
    items: T[],
    countryCode: string | undefined | null,
): T[] {
    if (!shouldHideRwaMarketCategoriesForRegion(countryCode)) return items
    return items.filter((item) => !REGION_HIDDEN_RWA_KEYS.has(item.key))
}

/** 按地区过滤「主 Tab → 品类列表」整表 */
export function filterCategoryConfigByRegion(
    configByTab: Record<string, MarketCategoryItem[]>,
    countryCode: string | undefined | null,
): Record<string, MarketCategoryItem[]> {
    if (!shouldHideRwaMarketCategoriesForRegion(countryCode)) return configByTab
    return Object.fromEntries(
        Object.entries(configByTab).map(([tab, categories]) => [
            tab,
            filterMarketCategoryItemsByRegion(categories, countryCode),
        ]),
    )
}
// --- REGION-RWA-FILTER end ---

export const MARKET_REFRESH_INTERVAL = 5000
export const MARKET_STALE_TIME = 4000

export const SCENE_DEFAULT_MAIN_TAB: Record<MarketScene, MainTabKey> = {
    home: 'hot',
    market: 'favorites',
    ranking: 'hot',
}

export const SCENE_PAGE_LIMIT: Record<MarketScene, number | 'all'> = {
    home: 7,
    market: 'all',
    ranking: 50,
}

export const SCENE_MAIN_TAB_KEYS: Record<MarketScene, string[]> = {
    home: ['favorites', 'hot', 'gainers', 'losers', 'new'],
    market: ['favorites', 'spot', 'futures'],
    ranking: ['hot', 'gainers', 'losers', 'new'],
}

export const LOCAL_CATEGORY_CONFIG_BY_SCENE: Record<
    MarketScene,
    Record<string, MarketCategoryItem[]>
> = {
    home: {
        favorites: [
            { key: 'all', labelKey: 'commonall_column_tab_all' },
            { key: 'rwa', labelKey: 'market_category_rwa' },
            { key: 'crypto', labelKey: 'stonks_cryptocurrency' },
            { key: 'rwa_futures', labelKey: 'market_category_rwa_futures' },
            { key: 'crypto_futures', labelKey: 'market_category_crypto_futures' },
        ],
        hot: [
            { key: 'rwa', labelKey: 'market_category_rwa' },
            { key: 'crypto', labelKey: 'stonks_cryptocurrency' },
            { key: 'rwa_futures', labelKey: 'market_category_rwa_futures' },
            { key: 'crypto_futures', labelKey: 'market_category_crypto_futures' },
        ],
        gainers: [
            { key: 'rwa', labelKey: 'market_category_rwa' },
            { key: 'crypto', labelKey: 'stonks_cryptocurrency' },
            { key: 'rwa_futures', labelKey: 'market_category_rwa_futures' },
            { key: 'crypto_futures', labelKey: 'market_category_crypto_futures' },
        ],
        losers: [
            { key: 'rwa', labelKey: 'market_category_rwa' },
            { key: 'crypto', labelKey: 'stonks_cryptocurrency' },
            { key: 'rwa_futures', labelKey: 'market_category_rwa_futures' },
            { key: 'crypto_futures', labelKey: 'market_category_crypto_futures' },
        ],
        new: [
            { key: 'rwa', labelKey: 'market_category_rwa' },
            { key: 'crypto', labelKey: 'stonks_cryptocurrency' },
            { key: 'rwa_futures', labelKey: 'market_category_rwa_futures' },
            { key: 'crypto_futures', labelKey: 'market_category_crypto_futures' },
        ],
    },
    market: {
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
            { key: 'rwa_futures', labelKey: 'market_category_rwa_futures' },
            { key: 'crypto_futures', labelKey: 'market_category_crypto_futures' },
        ],
    },
    ranking: {
        hot: [
            { key: 'rwa', labelKey: 'market_category_rwa' },
            { key: 'crypto', labelKey: 'stonks_cryptocurrency' },
            { key: 'rwa_futures', labelKey: 'market_category_rwa_futures' },
            { key: 'crypto_futures', labelKey: 'market_category_crypto_futures' },
        ],
        gainers: [
            { key: 'rwa', labelKey: 'market_category_rwa' },
            { key: 'crypto', labelKey: 'stonks_cryptocurrency' },
            { key: 'rwa_futures', labelKey: 'market_category_rwa_futures' },
            { key: 'crypto_futures', labelKey: 'market_category_crypto_futures' },
        ],
        losers: [
            { key: 'rwa', labelKey: 'market_category_rwa' },
            { key: 'crypto', labelKey: 'stonks_cryptocurrency' },
            { key: 'rwa_futures', labelKey: 'market_category_rwa_futures' },
            { key: 'crypto_futures', labelKey: 'market_category_crypto_futures' },
        ],
        new: [
            { key: 'rwa', labelKey: 'market_category_rwa' },
            { key: 'crypto', labelKey: 'stonks_cryptocurrency' },
            { key: 'rwa_futures', labelKey: 'market_category_rwa_futures' },
            { key: 'crypto_futures', labelKey: 'market_category_crypto_futures' },
        ],
    },
}

export const getSceneMainTabKeys = (scene: MarketScene) => [...SCENE_MAIN_TAB_KEYS[scene]]

export const getLocalCategoryConfig = (scene: MarketScene, tab: string): MarketCategoryItem[] => [
    ...(LOCAL_CATEGORY_CONFIG_BY_SCENE[scene][tab] ?? []),
]

/** 原始全量配置（各场景 × 主 Tab） */
export const getLocalCategoryConfigByKey = (
    scene: MarketScene,
): Record<string, MarketCategoryItem[]> =>
    Object.fromEntries(
        Object.entries(LOCAL_CATEGORY_CONFIG_BY_SCENE[scene]).map(([tab, categories]) => [
            tab,
            [...categories],
        ]),
    )

// [REGION-RWA-FILTER] 回退时删除本导出
/** 在「已知地区」下取配置（应用启动拉取 location 后由 Redux 提供 countryCode） */
export const getFilteredLocalCategoryConfigByKey = (
    scene: MarketScene,
    countryCode: string | undefined | null,
): Record<string, MarketCategoryItem[]> =>
    filterCategoryConfigByRegion(getLocalCategoryConfigByKey(scene), countryCode)
