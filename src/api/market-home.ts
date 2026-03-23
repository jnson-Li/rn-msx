import service from '@/api/request.js'
import type {
    FetchCategoryConfigParams,
    FetchMarketListParams,
    MarketCategoryConfigResponse,
    MarketListResponse,
} from '@/types/market'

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
}

function resolveBoardTab(tab: string) {
    return BOARD_TAB_BY_UI_TAB[tab] ?? tab
}

function resolveBoardProduct(category: string) {
    return BOARD_PRODUCT_BY_CATEGORY[category] ?? 4
}

function buildMarketListRequest(params: FetchMarketListParams) {
    return {
        url: '/api/v1/stockhome/market_board',
        params: {
            tab: resolveBoardTab(params.tab),
            product: resolveBoardProduct(params.category),
            limit: MARKET_BOARD_LIMIT_BY_SCENE[params.scene],
        },
    }
}

export const getMarketCategoryConfig = async (
    params: FetchCategoryConfigParams,
): Promise<{ data: MarketCategoryConfigResponse }> => {
    return service({
        url: `/api/v1/market/categoryConfig`,
        method: 'get',
        params,
    })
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
