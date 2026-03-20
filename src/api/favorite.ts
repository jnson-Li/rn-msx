import service from '@/api/request.js'

const ENABLE_FAVORITE_MOCK = true

function mockDelay<T>(data: T, ms = 400): Promise<{ data: T }> {
    return new Promise((resolve) => {
        setTimeout(() => resolve({ data }), ms)
    })
}

export const getFavoriteRecommendList = async (): Promise<{
    data: {
        list: Array<{
            symbol: string
            name: string
            quoteSymbol: string
        }>
    }
}> => {
    if (ENABLE_FAVORITE_MOCK) {
        return mockDelay({
            list: [
                { symbol: 'AAPL.M', name: 'Apple Inc', quoteSymbol: '/USDT' },
                { symbol: 'MSFT.M', name: 'Microsoft Corp', quoteSymbol: '/USDT' },
                { symbol: 'GOOGL.M', name: 'Alphabet Inc', quoteSymbol: '/USDT' },
                { symbol: 'AMZN.M', name: 'Amazon.com Inc', quoteSymbol: '/USDT' },
                { symbol: 'META.M', name: 'Meta Platforms', quoteSymbol: '/USDT' },
                { symbol: 'NVDA.M', name: 'Nvidia Corporation', quoteSymbol: '/USDT' },
                { symbol: 'TSLA.M', name: 'Tesla Inc', quoteSymbol: '/USDT' },
                { symbol: 'NFLX.M', name: 'Netflix Inc', quoteSymbol: '/USDT' },
            ],
        })
    }

    return service({
        url: `/api/v1/favorite/recommend`,
        method: 'get',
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
    symbols: string[]
}): Promise<{
    data: {
        success: boolean
        symbols: string[]
    }
}> => {
    if (ENABLE_FAVORITE_MOCK) {
        return mockDelay({
            success: true,
            symbols: data.symbols,
        })
    }

    return service({
        url: `/api/v1/favorite/add`,
        method: 'post',
        data,
    })
}
