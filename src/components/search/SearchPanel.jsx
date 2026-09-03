import React, { useState, useCallback, useEffect, useRef } from 'react'
import { View, TextInput, Pressable, Keyboard } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { jsTheme } from '@/theme/jstheme'
import AppText from '@/components/AppText'
import SearchHistory from './SearchHistory'
import HotSearchList from './HotSearchList'
import SearchResultList from './SearchResultList'
import SearchSkeleton from './SearchSkeleton'
import { searchAll, getSearchHotList } from '@/api/search'
import { favoriteAdd, favoriteDelete } from '@/api/us-trade'
import { getMarketList } from '@/api/market-home'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import { useToast } from '@/hooks/useToast.jsx'
import SearchInputCancel from '@/assets/icon/search/SearchInputCancel'
import SearchIcon from '@/assets/icon/search/SearchIcon'
import { useAppFontStyle } from '@/components/AppText'

const SEARCH_DELAY = 400
const HISTORY_STORAGE_KEY = 'search_history'
const MAX_HISTORY = 20
const SPECIAL_HOT_UIDS = new Set(['12387', '172692'])
const normalizeFavoriteSymbol = (symbol = '') => String(symbol).replace(/\.M$/i, '')
const buildHotFavoriteSymbol = (item, type) => {
    const normalized = normalizeFavoriteSymbol(item?.symbol)
    if (!normalized) return ''
    if (type !== 3) return normalized

    const quote = String(item?.sub_symbol || 'USDT')
        .replace('/', '')
        .toUpperCase()
    const upper = normalized.toUpperCase()
    if (upper.endsWith(quote)) return normalized
    return `${normalized}${quote}`
}
const resolveHotFavoriteType = (item) => {
    const product = Number(item?.product)
    if (product === 1) return 1
    if (product === 2) return 2
    if (product === 3) return 3

    // hot list fallback: `.M` usually means RWA symbol
    return /\.M$/i.test(item?.symbol || '') ? 1 : 3
}
const normalizeHotSymbol = (symbol = '', quote = 'USDT') => {
    const raw = String(symbol || '')
    if (!raw) return ''

    const normalizedQuote = String(quote || 'USDT')
        .replace('/', '')
        .toUpperCase()
    const upper = raw.toUpperCase()
    if (upper.endsWith(normalizedQuote)) {
        return raw.slice(0, Math.max(0, raw.length - normalizedQuote.length))
    }

    return raw
}
const mapHomeCryptoItemToHotItem = (item = {}) => {
    const quote = 'USDT'
    const symbol = normalizeHotSymbol(item?.symbol, quote)
    const price = Number(item?.price ?? item?.lastPrice ?? 0)
    const changePct = Number(item?.chg_pct ?? item?.changePct ?? item?.todaysChangePerc ?? 0)

    return {
        ...item,
        icon: item?.icon || item?.logo || '',
        symbol,
        sub_symbol: quote,
        price,
        chg_pct: changePct,
        product: Number(item?.product ?? 3),
        is_collect: 0,
        __hotCategory: 'crypto',
    }
}

const SearchPanel = ({
    visible,
    onClose,
    hintText = '',
    onItemPress,
    onInfoPress,
    onViewMore = undefined,
}) => {
    const insets = useSafeAreaInsets()
    const theme = useSelector((state) => state.user.theme)
    const userInfo = useSelector((state) => state.user.userInfo)
    const colors = jsTheme[theme]
    const { t } = useTranslation()
    const { requireLogin } = useRequireLogin()
    const toast = useToast()
    const inputRef = useRef(null)

    const [searchText, setSearchText] = useState('')
    const [loading, setLoading] = useState(false)
    const [searchResults, setSearchResults] = useState(null)
    const [history, setHistory] = useState([])
    const [hotList, setHotList] = useState([])
    const [hotLoading, setHotLoading] = useState(false)
    const [hideHotFavorite, setHideHotFavorite] = useState(false)

    const showToast = useCallback(
        (message, type = 'success') => {
            toast.show({
                message,
                type,
                duration: 2000,
                position: 'center',
                offset: -20,
            })
        },
        [toast],
    )

    const loadHistory = useCallback(async () => {
        try {
            const raw = await AsyncStorage.getItem(HISTORY_STORAGE_KEY)
            if (raw) setHistory(JSON.parse(raw))
        } catch {}
    }, [])

    const saveHistory = useCallback(async (list) => {
        try {
            await AsyncStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(list))
        } catch {}
    }, [])

    const addToHistory = useCallback(
        (keyword) => {
            const trimmed = keyword.trim()
            if (!trimmed) return
            setHistory((prev) => {
                const filtered = prev.filter((k) => k !== trimmed)
                const next = [trimmed, ...filtered].slice(0, MAX_HISTORY)
                saveHistory(next)
                return next
            })
        },
        [saveHistory],
    )

    const clearHistory = useCallback(() => {
        setHistory([])
        AsyncStorage.removeItem(HISTORY_STORAGE_KEY)
    }, [])

    const loadHotList = useCallback(async () => {
        const uid = String(userInfo?.id ?? '')
        const isSpecialHotUser = SPECIAL_HOT_UIDS.has(uid)
        setHotLoading(true)
        try {
            if (!isSpecialHotUser) {
                const res = await getSearchHotList()
                const list = res?.data?.list ?? (Array.isArray(res?.data) ? res.data : null)
                setHotList(Array.isArray(list) ? list : [])
                setHideHotFavorite(false)
                return
            }

            const homeCryptoRes = await getMarketList({
                scene: 'home',
                tab: 'hot',
                category: 'crypto',
            })
            const homeCryptoList = Array.isArray(homeCryptoRes?.data?.list)
                ? homeCryptoRes.data.list
                : []
            const mappedCryptoList = homeCryptoList.map(mapHomeCryptoItemToHotItem)
            setHotList(mappedCryptoList)
            setHideHotFavorite(true)
        } catch (e) {
            console.warn('[search] hot list failed:', e)
        } finally {
            setHotLoading(false)
        }
    }, [userInfo?.id])

    useEffect(() => {
        if (visible) {
            loadHistory()
            loadHotList()
        } else {
            setSearchText('')
            setSearchResults(null)
        }
    }, [visible, loadHistory, loadHotList])

    useEffect(() => {
        const keyword = searchText.trim()
        if (!keyword) {
            setSearchResults(null)
            return
        }

        setLoading(true)
        const timer = setTimeout(async () => {
            try {
                addToHistory(keyword)
                const res = await searchAll({ keyword })
                if (res?.data) {
                    const favoriteFields = ['rwa', 'crypto', 'contract'].flatMap((category) =>
                        (Array.isArray(res.data[category]) ? res.data[category] : []).map(
                            (item) => ({
                                category,
                                symbol: item.symbol,
                                is_collect: item.is_collect,
                            }),
                        ),
                    )
                    setSearchResults(res.data)
                }
            } catch (e) {
                console.warn('[search] request failed:', e)
            } finally {
                setLoading(false)
            }
        }, SEARCH_DELAY)

        return () => clearTimeout(timer)
    }, [searchText, addToHistory])

    const handleSelectHistory = useCallback((keyword) => {
        setSearchText(keyword)
    }, [])

    const hotFavPendingRef = useRef(new Set())
    const doHotToggleFavorite = useCallback(
        async (item) => {
            const type = resolveHotFavoriteType(item)
            const symbol = buildHotFavoriteSymbol(item, type)
            if (!symbol || !type) return
            const lockKey = symbol
            if (hotFavPendingRef.current.has(lockKey)) return
            hotFavPendingRef.current.add(lockKey)

            const wasCollected = item.is_collect === 1
            const newState = wasCollected ? 2 : 1

            setHotList((prev) =>
                prev.map((it) =>
                    it.symbol === item.symbol ? { ...it, is_collect: newState } : it,
                ),
            )

            try {
                if (wasCollected) {
                    await favoriteDelete({ symbol, type })
                    showToast(t('trade_tutorials_tooltips_remove_from_favorites'))
                } else {
                    await favoriteAdd({ symbol, type })
                    showToast(t('stonks_add_to_favorites'))
                }
            } catch (e) {
                setHotList((prev) =>
                    prev.map((it) =>
                        it.symbol === item.symbol
                            ? { ...it, is_collect: wasCollected ? 1 : 2 }
                            : it,
                    ),
                )
                showToast(e?.message || t('commonall_error_toast'), 'error')
                console.warn('[search] hot favorite toggle failed:', e)
            } finally {
                hotFavPendingRef.current.delete(lockKey)
            }
        },
        [showToast, t],
    )

    const handleHotToggleFavorite = useCallback(
        (item) => {
            requireLogin(
                () => doHotToggleFavorite(item),
                undefined,
                () => onClose?.(),
            )
        },
        [requireLogin, doHotToggleFavorite, onClose],
    )
    const inputFontStyle = useAppFontStyle({
        fontFamily: 'regular',
        useFontForAllLanguages: true,
    })
    const handleCancel = useCallback(() => {
        Keyboard.dismiss()
        setSearchText('')
        onClose?.()
    }, [onClose])

    const handleSubmitSearch = useCallback(() => {
        const typed = searchText.trim()
        if (typed) return

        // 无输入时，用热搜占位词发起搜索（去掉 🔥 前缀）
        const hintKeyword = String(hintText || '')
            .replace(/^🔥\s*/, '')
            .trim()
        if (!hintKeyword) return
        setSearchText(hintKeyword)
    }, [searchText, hintText])

    const hasInput = searchText.trim().length > 0

    if (!visible) return null

    return (
        <View
            style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: colors.bgColor,
                paddingTop: 8,
                paddingBottom: insets.bottom,
                zIndex: 100,
            }}
        >
            <View
                style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingHorizontal: 16,
                    paddingBottom: 8,
                }}
            >
                <View
                    style={{
                        flex: 1,
                        flexDirection: 'row',
                        alignItems: 'center',
                        height: 38,
                        borderRadius: 19,
                        backgroundColor: colors.colorBackgroundPrimary50,
                        paddingHorizontal: 12,
                    }}
                >
                    <SearchIcon />
                    <TextInput
                        ref={inputRef}
                        value={searchText}
                        onChangeText={setSearchText}
                        placeholder={hintText || t('toptabs_search')}
                        placeholderTextColor={colors.colorTextSubtleWeak}
                        autoFocus
                        style={[
                            {
                                flex: 1,
                                marginLeft: 8,
                                fontSize: 14,
                                color: colors.colorText,
                            },
                        ]}
                        returnKeyType="search"
                        onSubmitEditing={handleSubmitSearch}
                    />
                    {hasInput && (
                        <Pressable hitSlop={8} onPress={() => setSearchText('')}>
                            <SearchInputCancel />
                        </Pressable>
                    )}
                </View>
                <Pressable onPress={handleCancel} style={{ marginLeft: 12 }}>
                    <AppText style={{ fontSize: 15, color: colors.colorText }} fontFamily="regular">
                        {t('colisting_general_btn_cancel')}
                    </AppText>
                </Pressable>
            </View>

            {loading ? (
                <SearchSkeleton />
            ) : hasInput && searchResults ? (
                <SearchResultList
                    searchText={searchText}
                    searchResults={searchResults}
                    onItemPress={onItemPress}
                    onInfoPress={onInfoPress}
                    onViewMore={onViewMore}
                    onSearchResultsChange={setSearchResults}
                    onToast={showToast}
                    onRequireLogin={(action) => requireLogin(action, undefined, () => onClose?.())}
                    enabled={visible}
                />
            ) : hotLoading ? (
                <SearchSkeleton />
            ) : (
                <HotSearchList
                    data={hotList}
                    onItemPress={(item) => onItemPress?.(item, item?.__hotCategory || 'rwa')}
                    onToggleFavorite={handleHotToggleFavorite}
                    showFavorite={!hideHotFavorite}
                    enabled={visible}
                    ListHeaderComponent={
                        <SearchHistory
                            history={history}
                            onSelect={handleSelectHistory}
                            onClear={clearHistory}
                        />
                    }
                />
            )}
        </View>
    )
}

export default SearchPanel
