import service from '@/api/request.js'
import type { FetchMarketListParams, MarketListResponse } from '@/types/market'

const MARKET_BOARD_LIMIT_BY_SCENE: Record<FetchMarketListParams['scene'], number> = {
    home: 7,
    market: 500,
    ranking: 50,
}

const BOARD_TAB_BY_UI_TAB: Record<string, string> = {
    favorites: 'favorite',
    hot: 'hot',
    spot: 'hot',
    futures: 'hot',
    gainers: 'gainers',
    losers: 'losers',
    new: 'new',
}

const BOARD_PRODUCT_BY_CATEGORY: Record<string, number> = {
    '1': 1,
    '2': 2,
    '3': 3,
    '4': 4,
    all: 4,
    rwa: 1,
    rwa_futures: 2,
    crypto_futures: 3,
    crypto: 3,
}

function resolveBoardTab(tab: string) {
    return BOARD_TAB_BY_UI_TAB[tab] ?? tab
}

function resolveBoardProduct(category: string) {
    return BOARD_PRODUCT_BY_CATEGORY[category] ?? 4
}

/** 接口 query：sortBy=price | changePerc，sortOrder=asc | desc */
function resolveSortBy(sortField?: FetchMarketListParams['sortField']) {
    if (!sortField) return undefined
    if (sortField === 'lastPrice') return 'price'
    if (sortField === 'changePct') return 'changePerc'
    return undefined
}

function buildMarketListRequest(params: FetchMarketListParams) {
    const sortBy = resolveSortBy(params.sortField)
    const sortOrder =
        params.sortOrder === 'asc' || params.sortOrder === 'desc' ? params.sortOrder : undefined
    const limit =
        params.tab === 'favorites'
            ? MARKET_BOARD_LIMIT_BY_SCENE.market
            : MARKET_BOARD_LIMIT_BY_SCENE[params.scene]

    const isCryptoSpot = params.category === 'crypto'

    const url = isCryptoSpot ? '/api/v1/stockhome/market_board_spot' : '/api/v1/stockhome/market_board'

    return {
        url,
        params: {
            tab: resolveBoardTab(params.tab),
            product: resolveBoardProduct(params.category),
            limit,
            ...(params.tags !== undefined ? { tags: params.tags } : {}),
            ...(sortBy && sortOrder ? { sortBy, sortOrder } : {}),
        },
    }
}

export const getMarketList = async (
    params: FetchMarketListParams,
): Promise<{ data: MarketListResponse }> => {
    const request = buildMarketListRequest(params)
    return service({
        url: request.url,
        method: 'get',
        params: request.params,
    })
}
