import type { MarketScene, MainTabKey } from '@/types/market'

export const MARKET_REFRESH_INTERVAL = 5000
export const MARKET_STALE_TIME = 4000

export const SCENE_DEFAULT_MAIN_TAB: Record<MarketScene, MainTabKey> = {
    home: 'favorites',
    market: 'favorites',
    ranking: 'hot',
}

export const SCENE_PAGE_LIMIT: Record<MarketScene, number | 'all'> = {
    home: 7,
    market: 'all',
    ranking: 50,
}
