import { getMarketList } from '@/api/market-home'
import type { AppDispatch } from '@/store'
import {
    fetchMarketListFailure,
    fetchMarketListStart,
    fetchMarketListSuccess,
} from '@/store/slices/market-data-slice'
import { replaceFavoriteSymbols } from '@/store/slices/favorite-slice'
import type { MarketScene, SortState } from '@/types/market'

export interface FavoriteListRefreshParams {
    scene: Extract<MarketScene, 'home' | 'market'>
    category: string
    sort: SortState
}

export async function syncFavoriteMarketList(
    dispatch: AppDispatch,
    params: FavoriteListRefreshParams,
) {
    dispatch(
        fetchMarketListStart({
            scene: params.scene,
            tab: 'favorites',
            category: params.category,
            sort: params.sort,
        }),
    )

    try {
        const res = await getMarketList({
            scene: params.scene,
            tab: 'favorites',
            category: params.category,
            sortField: params.sort.field ?? undefined,
            sortOrder: params.sort.order ?? undefined,
        })
        const list = res.data.list ?? []

        dispatch(
            fetchMarketListSuccess({
                scene: params.scene,
                tab: 'favorites',
                category: params.category,
                sort: params.sort,
                list,
                total: res.data.total ?? 0,
            }),
        )
        dispatch(
            replaceFavoriteSymbols(
                list.map((item) => item.symbol).filter((symbol): symbol is string => Boolean(symbol)),
            ),
        )

        return res
    } catch (error: any) {
        dispatch(
            fetchMarketListFailure({
                scene: params.scene,
                tab: 'favorites',
                category: params.category,
                sort: params.sort,
                error: error?.message || 'Request failed',
            }),
        )
        throw error
    }
}
