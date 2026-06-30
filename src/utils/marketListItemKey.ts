import type { MarketRowItem } from '@/types/market'

function getFavoriteProduct(item: MarketRowItem) {
    const product = Number(item?.product ?? item?.favoriteType ?? item?.type)
    return Number.isFinite(product) ? product : undefined
}

/** 与 MarketList 行 key 保持一致，供 quoteMap 投影使用。 */
export function getMarketListItemKey(item: MarketRowItem, _index = 0) {
    const product = getFavoriteProduct(item) ?? ''
    const favId = item.fav_id
    const normalizedFavId = favId === undefined || favId === null || favId === '' ? 'no-fav' : favId

    return `${normalizedFavId}:${item.symbol}:${product}`
}

/** 与 FavoritesContent 收藏行 quote key 保持一致。 */
export function getMarketFavoriteQuoteKey(item: MarketRowItem) {
    const favId = item?.fav_id
    const normalizedFavId = favId === undefined || favId === null || favId === '' ? 'no-fav' : favId
    const product = Number(item?.product ?? item?.favoriteType ?? item?.type)
    const normalizedProduct = Number.isFinite(product) ? product : ''

    return `${normalizedFavId}:${item?.symbol ?? ''}:${normalizedProduct}`
}
