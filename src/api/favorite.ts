import service from '@/api/request.js'
import type { FavoriteBatchItem } from '@/types/favorite'
import type { MarketRowItem } from '@/types/market'

const ENABLE_FAVORITE_MOCK = false

type FavoriteRecommendResponse = {
    data: {
        list: any[]
    }
}

let favoriteRecommendRequest: Promise<FavoriteRecommendResponse> | null = null

function mockDelay<T>(data: T, ms = 400): Promise<{ data: T }> {
    return new Promise((resolve) => {
        setTimeout(() => resolve({ data }), ms)
    })
}

export const getFavoriteRecommendList = (): Promise<FavoriteRecommendResponse> => {
    if (ENABLE_FAVORITE_MOCK) {
        return mockDelay({
            list: [
                { symbol: 'AAPL.M', name: 'Apple Inc', quoteSymbol: '/USDT', type: 1 },
                { symbol: 'MSFT.M', name: 'Microsoft Corp', quoteSymbol: '/USDT', type: 1 },
                { symbol: 'GOOGL.M', name: 'Alphabet Inc', quoteSymbol: '/USDT', type: 1 },
                { symbol: 'AMZN.M', name: 'Amazon.com Inc', quoteSymbol: '/USDT', type: 1 },
                { symbol: 'META.M', name: 'Meta Platforms', quoteSymbol: '/USDT', type: 1 },
                { symbol: 'NVDA.M', name: 'Nvidia Corporation', quoteSymbol: '/USDT', type: 1 },
                { symbol: 'TSLA.M', name: 'Tesla Inc', quoteSymbol: '/USDT', type: 1 },
                { symbol: 'NFLX.M', name: 'Netflix Inc', quoteSymbol: '/USDT', type: 1 },
            ],
        })
    }

    if (!favoriteRecommendRequest) {
        favoriteRecommendRequest = service({
            url: `/api/v1/stockhome/market_board`,
            method: 'get',
            params: {
                tab: 'select',
                product: 3,
                limit: 7,
            },
        }).finally(() => {
            favoriteRecommendRequest = null
        })
    }

    return favoriteRecommendRequest
}

export const addUserFavorites = async (data: {
    items: FavoriteBatchItem[]
}): Promise<{
    data: {
        success: boolean
        symbols: string[]
    }
}> => {
    if (ENABLE_FAVORITE_MOCK) {
        return mockDelay({
            success: true,
            symbols: data.items.map((item) => item.symbol),
        })
    }
    return service({
        url: `/api/v1/favorite/batch`,
        method: 'post',
        data,
    })
}

export const dragSortFavorites = async (data: {
    ids: Array<number | string>
}): Promise<{
    data: {
        success?: boolean
    }
}> => {
    return service({
        url: `/api/v1/favorite/dragSort`,
        method: 'post',
        data,
    })
}
