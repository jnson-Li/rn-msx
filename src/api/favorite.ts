import service from '@/api/request.js'
import type { FavoriteBatchItem } from '@/types/favorite'
import type { MarketRowItem } from '@/types/market'

const ENABLE_FAVORITE_MOCK = false

function mockDelay<T>(data: T, ms = 400): Promise<{ data: T }> {
    return new Promise((resolve) => {
        setTimeout(() => resolve({ data }), ms)
    })
}

export const getFavoriteRecommendList = async (): Promise<{
    data: {
        list: any[]
    }
}> => {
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

    return service({
        url: `/api/v1/stockhome/market_board`,
        method: 'get',
        params: {
            tab: 'select',
            product: 3,
            limit: 7,
        },
    })
}

export const getUserFavorites = async (): Promise<{
    data: {
        symbols: string[]
    }
}> => {
    if (ENABLE_FAVORITE_MOCK) {
        return mockDelay({
            symbols: [],
        })
    }

    return service({
        url: `/api/v1/favorite/list`,
        method: 'get',
    })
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
    console.log('[ 一键添加收藏 ] >', data)
    return service({
        url: `/api/v1/favorite/batch`,
        method: 'post',
        data,
    })
}
