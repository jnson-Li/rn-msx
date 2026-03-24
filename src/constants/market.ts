import type { MarketCategoryItem, MarketScene, MainTabKey } from '@/types/market'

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

export const getLocalCategoryConfigByKey = (
    scene: MarketScene,
): Record<string, MarketCategoryItem[]> =>
    Object.fromEntries(
        Object.entries(LOCAL_CATEGORY_CONFIG_BY_SCENE[scene]).map(([tab, categories]) => [
            tab,
            [...categories],
        ]),
    )
