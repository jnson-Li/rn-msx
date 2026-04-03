import React, { useState, useCallback, useEffect, useRef } from 'react'
import { View, TextInput, Text, Pressable, Keyboard } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { jsTheme } from '@/theme/jstheme'
import SearchHistory from './SearchHistory'
import HotSearchList from './HotSearchList'
import SearchResultList from './SearchResultList'
import SearchSkeleton from './SearchSkeleton'
import { searchAll, getSearchHotList } from '@/api/search'
import { favoriteAdd, favoriteDelete } from '@/api/us-trade'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import { useToast } from '@/hooks/useToast.jsx'
import SearchInputCancel from '@/assets/icon/search/SearchInputCancel'
import SearchIcon from '@/assets/icon/search/SearchIcon'

const SEARCH_DELAY = 400
const HISTORY_STORAGE_KEY = 'search_history'
const MAX_HISTORY = 20
const normalizeFavoriteSymbol = (symbol = '') => String(symbol).replace(/\.M$/i, '')
const buildHotFavoriteSymbol = (item, type) => {
    const normalized = normalizeFavoriteSymbol(item?.symbol)
    if (!normalized) return ''
    if (type !== 3) return normalized

    const quote = String(item?.sub_symbol || 'USDT').replace('/', '').toUpperCase()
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

    const showToast = useCallback((message) => {
        toast.show({
            message,
            type: 'success',
            duration: 2000,
            position: 'top',
            offset: -20,
        })
    }, [toast])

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
        setHotLoading(true)
        try {
            const res = await getSearchHotList()
            const list = res?.data?.list ?? (Array.isArray(res?.data) ? res.data : null)
            if (Array.isArray(list) && list.length > 0) {
                setHotList(list)
            }
        } catch (e) {
            console.warn('[search] hot list failed:', e)
        } finally {
            setHotLoading(false)
        }
    }, [])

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
    const doHotToggleFavorite = useCallback(async (item) => {
        const type = resolveHotFavoriteType(item)
        const symbol = buildHotFavoriteSymbol(item, type)
        if (!symbol || !type) return
        const lockKey = symbol
        if (hotFavPendingRef.current.has(lockKey)) return
        hotFavPendingRef.current.add(lockKey)

        const wasCollected = item.is_collect === 1
        const newState = wasCollected ? 2 : 1

        setHotList((prev) =>
            prev.map((it) => (it.symbol === item.symbol ? { ...it, is_collect: newState } : it)),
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
                    it.symbol === item.symbol ? { ...it, is_collect: wasCollected ? 1 : 2 } : it,
                ),
            )
            console.warn('[search] hot favorite toggle failed:', e)
        } finally {
            hotFavPendingRef.current.delete(lockKey)
        }
    }, [showToast, t])

    const handleHotToggleFavorite = useCallback((item) => {
        requireLogin(() => doHotToggleFavorite(item), undefined, () => onClose?.())
    }, [requireLogin, doHotToggleFavorite, onClose])

    const handleCancel = useCallback(() => {
        Keyboard.dismiss()
        setSearchText('')
        onClose?.()
    }, [onClose])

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
                        style={{
                            flex: 1,
                            height: 36,
                            marginLeft: 8,
                            fontSize: 14,
                            lineHeight: 18,
                            color: colors.colorText,
                            padding: 0,
                            margin: 0,
                            textAlignVertical: 'center',
                            includeFontPadding: false,
                        }}
                        returnKeyType="search"
                    />
                    {hasInput && (
                        <Pressable hitSlop={8} onPress={() => setSearchText('')}>
                            <SearchInputCancel />
                        </Pressable>
                    )}
                </View>
                <Pressable onPress={handleCancel} style={{ marginLeft: 12 }}>
                    <Text style={{ fontSize: 15, color: colors.colorText }}>
                        {t('colisting_general_btn_cancel')}
                    </Text>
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
                />
            ) : hotLoading ? (
                <SearchSkeleton />
            ) : (
                <HotSearchList
                    data={hotList}
                    onItemPress={(item) => onItemPress?.(item, 'rwa')}
                    onToggleFavorite={handleHotToggleFavorite}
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
