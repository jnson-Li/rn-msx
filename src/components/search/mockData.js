export const HOT_SEARCH_LIST = [
    {
        id: '1',
        symbol: 'TSLA.M',
        quote: 'USDT',
        icon: 'https://cdn.mystonks.org/token-icons/tsla.png',
        price: '839.14',
        change: -0.98,
        isFavorite: false,
    },
    {
        id: '2',
        symbol: 'NVIDIA.M',
        quote: 'USDT',
        icon: 'https://cdn.mystonks.org/token-icons/nvidia.png',
        price: '839.14',
        change: 4.23,
        isFavorite: true,
    },
    {
        id: '3',
        symbol: 'BIDU.M',
        quote: 'USDT',
        icon: 'https://cdn.mystonks.org/token-icons/bidu.png',
        price: '839.14',
        change: 4.23,
        isFavorite: true,
    },
    {
        id: '4',
        symbol: 'SNAP.M',
        quote: 'USDT',
        icon: 'https://cdn.mystonks.org/token-icons/snap.png',
        price: '839.14',
        change: -0.98,
        isFavorite: false,
    },
    {
        id: '5',
        symbol: 'DASH.M',
        quote: 'USDT',
        icon: 'https://cdn.mystonks.org/token-icons/dash.png',
        price: '839.14',
        change: -0.98,
        isFavorite: false,
    },
    {
        id: '6',
        symbol: 'PYPL.M',
        quote: 'USDT',
        icon: 'https://cdn.mystonks.org/token-icons/pypl.png',
        price: '839.14',
        change: 0,
        isFavorite: false,
    },
    {
        id: '7',
        symbol: 'COIN.M',
        quote: 'USDT',
        icon: 'https://cdn.mystonks.org/token-icons/coin.png',
        price: '839.14',
        change: 0,
        isFavorite: false,
    },
    {
        id: '8',
        symbol: 'ADBE.M',
        quote: 'USDT',
        icon: 'https://cdn.mystonks.org/token-icons/adbe.png',
        price: '839.14',
        change: 4.23,
        isFavorite: false,
    },
    {
        id: '9',
        symbol: 'HOOD.M',
        quote: 'USDT',
        icon: 'https://cdn.mystonks.org/token-icons/hood.png',
        price: '839.14',
        change: 4.23,
        isFavorite: false,
    },
    {
        id: '10',
        symbol: 'FUTU.M',
        quote: 'USDT',
        icon: 'https://cdn.mystonks.org/token-icons/futu.png',
        price: '839.14',
        change: -0.98,
        isFavorite: false,
    },
]

const CATEGORY_ITEMS_RWA = [
    {
        id: 'r1',
        symbol: 'TSLA.M',
        quote: 'USDT',
        icon: 'https://cdn.mystonks.org/token-icons/tsla.png',
        price: '839.14',
        change: -0.98,
        isFavorite: false,
    },
    {
        id: 'r2',
        symbol: 'NVIDIA.M',
        quote: 'USDT',
        icon: 'https://cdn.mystonks.org/token-icons/nvidia.png',
        price: '839.14',
        change: 4.23,
        isFavorite: true,
    },
    {
        id: 'r3',
        symbol: 'BIDU.M',
        quote: 'USDT',
        icon: 'https://cdn.mystonks.org/token-icons/bidu.png',
        price: '839.14',
        change: 4.23,
        isFavorite: true,
    },
]

const CATEGORY_ITEMS_CRYPTO = [
    {
        id: 'c1',
        symbol: 'BTC',
        quote: 'USDT',
        icon: 'https://cdn.mystonks.org/token-icons/btc.png',
        price: '839.14',
        change: -0.98,
        isFavorite: false,
    },
    {
        id: 'c2',
        symbol: 'ETH',
        quote: 'USDT',
        icon: 'https://cdn.mystonks.org/token-icons/eth.png',
        price: '839.14',
        change: 4.23,
        isFavorite: false,
    },
    {
        id: 'c3',
        symbol: 'SOL',
        quote: 'USDT',
        icon: 'https://cdn.mystonks.org/token-icons/sol.png',
        price: '839.14',
        change: 4.23,
        isFavorite: false,
    },
]

const CATEGORY_ITEMS_FUTURES = [
    {
        id: 'f1',
        symbol: 'BTCUSDT',
        quote: 'Perp',
        icon: 'https://cdn.mystonks.org/token-icons/btc.png',
        price: '839.14',
        change: -0.98,
        isFavorite: false,
    },
    {
        id: 'f2',
        symbol: 'BTCUSDT',
        quote: 'Perp',
        icon: 'https://cdn.mystonks.org/token-icons/btc.png',
        price: '839.14',
        change: 4.23,
        isFavorite: false,
    },
    {
        id: 'f3',
        symbol: 'VLM-USD',
        quote: 'Perp',
        icon: 'https://cdn.mystonks.org/token-icons/vlm.png',
        price: '839.14',
        change: 4.23,
        isFavorite: false,
    },
]

const ACTIVITY_ITEMS = [
    {
        id: 'a1',
        title: 'SVP Transport or Check-in · Daily Airdrop Rewards Phase 3',
        time: 'Published 3 hours ago',
        description:
            'Spring, breeze and Cherry Blossom Rendezvous. New Lists Receive 1888 USDT, and existing Lists who invite friends...',
    },
    {
        id: 'a2',
        title: "Summer Contest & Enjoy an Island Getaway. New users receive 1000 USDT and get a mystery lucky draw!",
        time: 'Published 12 hours ago',
        description: '',
    },
]

export const SEARCH_CATEGORIES = [
    { key: 'all', label: 'All' },
    { key: 'rwa', label: 'RWA' },
    { key: 'crypto', label: 'Crypto' },
    { key: 'futures', label: 'Futures' },
    { key: 'activity', label: 'Activity' },
]

export const SEARCH_RESULTS = {
    rwa: { title: 'RWA', items: CATEGORY_ITEMS_RWA },
    crypto: { title: 'Crypto', items: CATEGORY_ITEMS_CRYPTO },
    futures: { title: 'Futures', items: CATEGORY_ITEMS_FUTURES },
    activity: { title: 'Activity', items: ACTIVITY_ITEMS },
}
