import service from '@/api/request.js'
import type {
    FetchCategoryConfigParams,
    FetchMarketListParams,
    MarketCategoryConfigResponse,
    MarketListResponse,
    MarketRowItem,
    MarketScene,
} from '@/types/market'

const ENABLE_MARKET_CATEGORY_MOCK = true
const MARKET_LIST_MOCK_BY_SCENE: Partial<Record<MarketScene, boolean>> = {
    market: true,
}

const HOME_RANKING_LIMIT_BY_SCENE: Record<'home' | 'ranking', number> = {
    home: 7,
    ranking: 50,
}

const BOARD_TAB_BY_UI_TAB: Record<string, string> = {
    favorites: 'favorite',
    hot: 'hot',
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
    crypto: 2,
    futures: 2,
    rwa_futures: 2,
    crypto_futures: 3,
}

const mockCategoryMap: Record<string, { key: string; label: string }[]> = {
    'home:favorites': [
        { key: 'rwa', label: 'RWA' },
        { key: 'crypto', label: 'Crypto' },
        { key: 'rwa_futures', label: 'RWA Futures' },
        { key: 'crypto_futures', label: 'Crypto Futures' },
    ],
    'home:hot': [
        { key: 'rwa', label: 'RWA' },
        { key: 'crypto', label: 'Crypto' },
        { key: 'rwa_futures', label: 'RWA Futures' },
        { key: 'crypto_futures', label: 'Crypto Futures' },
    ],
    'home:gainers': [
        { key: 'rwa', label: 'RWA' },
        { key: 'crypto', label: 'Crypto' },
    ],
    'home:losers': [
        { key: 'rwa', label: 'RWA' },
        { key: 'crypto', label: 'Crypto' },
    ],
    'home:new': [
        { key: 'crypto', label: 'Crypto' },
        { key: 'rwa', label: 'RWA' },
    ],

    'market:favorites': [
        { key: 'all', label: 'All' },
        { key: 'crypto', label: 'Crypto' },
        { key: 'rwa', label: 'RWA' },
        { key: 'futures', label: 'Futures' },
    ],
    'market:spot': [
        { key: 'crypto', label: 'Crypto' },
        { key: 'rwa', label: 'RWA' },
    ],
    'market:futures': [
        { key: 'rwa_futures', label: 'RWA Futures' },
        { key: 'crypto_futures', label: 'Crypto Futures' },
    ],

    'ranking:hot': [
        { key: 'rwa', label: 'RWA' },
        { key: 'crypto', label: 'Crypto' },
        { key: 'rwa_futures', label: 'RWA Futures' },
        { key: 'crypto_futures', label: 'Crypto Futures' },
    ],
    'ranking:gainers': [
        { key: 'rwa', label: 'RWA' },
        { key: 'crypto', label: 'Crypto' },
    ],
    'ranking:losers': [
        { key: 'rwa', label: 'RWA' },
        { key: 'crypto', label: 'Crypto' },
    ],
    'ranking:new': [
        { key: 'crypto', label: 'Crypto' },
        { key: 'rwa', label: 'RWA' },
    ],
}

const baseRows: MarketRowItem[] = [
    {
        symbol: 'TSLA.M',
        name: 'Tesla inc.',
        lastPrice: 399.78,
        changePct: 1.83,
        quoteSymbol: '/USDT',
    },
    {
        symbol: 'NVIDIA.M',
        name: 'Nvidia Corporation',
        lastPrice: 186.08,
        changePct: 2.13,
        quoteSymbol: '/USDT',
    },
    {
        symbol: 'BIDU.M',
        name: 'Baidu, Inc.',
        lastPrice: 126.29,
        changePct: -0.98,
        quoteSymbol: '/USDT',
    },
    {
        symbol: 'SNAP.M',
        name: 'Snap Inc.',
        lastPrice: 4.95,
        changePct: -0.98,
        quoteSymbol: '/USDT',
    },
    {
        symbol: 'DASH.M',
        name: 'DoorDash, Inc.',
        lastPrice: 170.76,
        changePct: 0.0,
        quoteSymbol: '/USDT',
    },
    {
        symbol: 'PYPL.M',
        name: 'PayPal Holdings',
        lastPrice: 399.78,
        changePct: 1.83,
        quoteSymbol: '/USDT',
    },
    {
        symbol: 'COIN.M',
        name: 'Coinbase Global',
        lastPrice: 399.78,
        changePct: 1.83,
        quoteSymbol: '/USDT',
    },
    {
        symbol: 'ADBE.M',
        name: 'Adobe Inc.',
        lastPrice: 126.29,
        changePct: -0.98,
        quoteSymbol: '/USDT',
    },
    {
        symbol: 'HOOD.M',
        name: 'Robinhood Markets',
        lastPrice: 4.95,
        changePct: 0.0,
        quoteSymbol: '/USDT',
    },
    {
        symbol: 'FUTU.M',
        name: 'Futu Holdings',
        lastPrice: 170.76,
        changePct: 1.83,
        quoteSymbol: '/USDT',
    },
    {
        symbol: 'AAPL.M',
        name: 'Apple Inc',
        lastPrice: 255.76,
        changePct: 1.83,
        quoteSymbol: '/USDT',
    },
    {
        symbol: 'AMZN.M',
        name: 'Amazon.com Inc',
        lastPrice: 209.53,
        changePct: 1.83,
        quoteSymbol: '/USDT',
    },
    {
        symbol: 'JD.M',
        name: 'JD.com Inc.',
        lastPrice: 50.53,
        changePct: 1.23,
        quoteSymbol: '/USDT',
    },
    {
        symbol: 'NFLX.M',
        name: 'Netflix Inc',
        lastPrice: 98.12,
        changePct: 1.83,
        quoteSymbol: '/USDT',
    },
    {
        symbol: 'INTU.M',
        name: 'Intuit Inc',
        lastPrice: 435.13,
        changePct: 1.83,
        quoteSymbol: '/USDT',
    },
]

function randomizeRows(count: number, category: string): MarketRowItem[] {
    const list = Array.from({ length: count }).map((_, idx) => {
        const row = baseRows[idx % baseRows.length]
        const drift = (Math.random() - 0.5) * 0.03
        const nextPrice = Number((row.lastPrice * (1 + drift)).toFixed(2))
        const nextChange = Number((row.changePct + drift * 100).toFixed(2))

        return {
            ...row,
            symbol: count > 20 ? `${row.symbol}${idx + 1}` : row.symbol,
            lastPrice: nextPrice,
            changePct: nextChange,
            name: category.includes('futures') ? `${row.name} Futures` : row.name,
        }
    })

    return list
}

function sortMockList(
    list: MarketRowItem[],
    sortField?: 'lastPrice' | 'changePct',
    sortOrder?: 'asc' | 'desc',
) {
    if (!sortField || !sortOrder) return list

    return [...list].sort((a, b) => {
        const av = a[sortField]
        const bv = b[sortField]
        return sortOrder === 'asc' ? av - bv : bv - av
    })
}

function getMockCount(scene: string, tab: string) {
    if (scene === 'home') return 7
    if (scene === 'ranking') return 50
    if (scene === 'market') return 300
    return 20
}

function mockDelay<T>(data: T, ms = 500): Promise<{ data: T }> {
    return new Promise((resolve) => {
        setTimeout(() => resolve({ data }), ms)
    })
}

function resolveBoardTab(tab: string) {
    return BOARD_TAB_BY_UI_TAB[tab] ?? tab
}

function resolveBoardProduct(category: string) {
    return BOARD_PRODUCT_BY_CATEGORY[category] ?? 4
}

function buildMarketListRequest(params: FetchMarketListParams) {
    if (params.scene === 'home' || params.scene === 'ranking') {
        return {
            url: '/api/v1/stockhome/market_board',
            params: {
                tab: resolveBoardTab(params.tab),
                product: resolveBoardProduct(params.category),
                limit: HOME_RANKING_LIMIT_BY_SCENE[params.scene],
            },
            clientSort: false,
        }
    }

    return {
        url: '/api/v1/market/list',
        params,
        clientSort: false,
    }
}

function normalizeMarketListResponse(
    data: any,
    sortField?: 'lastPrice' | 'changePct',
    sortOrder?: 'asc' | 'desc',
): MarketListResponse {
    const rawList = Array.isArray(data?.list) ? data.list : []
    const list = sortMockList(rawList, sortField, sortOrder)
    const total = typeof data?.total === 'number' ? data.total : list.length

    return {
        list,
        total,
    }
}

export const getMarketCategoryConfig = async (
    params: FetchCategoryConfigParams,
): Promise<{ data: MarketCategoryConfigResponse }> => {
    if (ENABLE_MARKET_CATEGORY_MOCK) {
        const key = `${params.scene}:${params.tab}`
        return mockDelay({
            categories: mockCategoryMap[key] ?? [],
        })
    }

    return service({
        url: `/api/v1/market/categoryConfig`,
        method: 'get',
        params,
    })
}

export const getMarketList = async (
    params: FetchMarketListParams,
): Promise<{ data: MarketListResponse }> => {
    const shouldUseMock = MARKET_LIST_MOCK_BY_SCENE[params.scene] ?? false

    if (shouldUseMock) {
        const count = getMockCount(params.scene, params.tab)
        const fullList = randomizeRows(count, params.category)
        const sortedList = sortMockList(fullList, params.sortField, params.sortOrder)

        return mockDelay({
            list: sortedList,
            total: sortedList.length,
        })
    }

    const request = buildMarketListRequest(params)
    const res = await service({
        url: request.url,
        method: 'get',
        params: request.params,
    })
    console.log('[ getMarketList ] >', res)
    if (!request.clientSort) {
        return res
    }

    return {
        data: normalizeMarketListResponse(res.data, params.sortField, params.sortOrder),
    }
}
