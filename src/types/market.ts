export type MarketScene = 'home' | 'market' | 'ranking'

export type HomeMainTabKey = 'favorites' | 'hot' | 'gainers' | 'losers' | 'new'
export type MarketMainTabKey = 'favorites' | 'spot' | 'futures'
export type RankingMainTabKey = 'hot' | 'gainers' | 'losers' | 'new'

export type MainTabKey = HomeMainTabKey | MarketMainTabKey | RankingMainTabKey

export type SortField = 'lastPrice' | 'changePct' | null
export type SortOrder = 'asc' | 'desc' | null

export interface SortState {
    field: SortField
    order: SortOrder
}

export interface MarketCategoryItem {
    key: string
    label: string
}

export interface MarketRowItem {
    symbol: string
    name: string
    lastPrice: number
    changePct: number
    logo?: string
    priceText?: string
    changeText?: string
    quoteSymbol?: string
}

export interface MarketListResponse {
    list: MarketRowItem[]
    total: number
}

export interface MarketCategoryConfigResponse {
    categories: MarketCategoryItem[]
}

export interface MarketCacheEntry {
    list: MarketRowItem[]
    total: number
    loading: boolean
    error: string | null
    lastUpdated: number | null
}

export interface SceneUIState {
    activeMainTab: string
    activeCategoryByTab: Record<string, string>
    sortByTab: Record<string, SortState>
}

export interface MarketState {
    uiByScene: Record<MarketScene, SceneUIState>
    categoryConfigByKey: Record<string, MarketCategoryItem[]>
    cacheByKey: Record<string, MarketCacheEntry>
}

export interface FetchMarketListParams {
    scene: MarketScene
    tab: string
    category: string
    sortField?: Exclude<SortField, null>
    sortOrder?: Exclude<SortOrder, null>
    page?: number
    pageSize?: number
}

export interface FetchCategoryConfigParams {
    scene: MarketScene
    tab: string
}
