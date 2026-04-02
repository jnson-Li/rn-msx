import { appStore } from '@/store'
import {
    addFavoriteSymbols,
    bumpFavoritesVersion,
    removeFavoriteSymbol,
} from '@/store/slices/favorite-slice'

export const notifyFavoriteAdded = (symbol) => {
    if (symbol) {
        appStore.dispatch(addFavoriteSymbols([symbol]))
    }

    appStore.dispatch(bumpFavoritesVersion())
}

export const notifyFavoriteRemoved = (symbol) => {
    if (symbol) {
        appStore.dispatch(removeFavoriteSymbol(symbol))
    }

    appStore.dispatch(bumpFavoritesVersion())
}

export const notifyFavoriteListChanged = () => {
    appStore.dispatch(bumpFavoritesVersion())
}
