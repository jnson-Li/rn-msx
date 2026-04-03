import React, { useState, useCallback, useEffect, useRef } from 'react'
import { Animated, View, TextInput, Text, TouchableOpacity, Keyboard, Modal } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { jsTheme } from '@/theme/jstheme'
import Icon from '@/components/Icon'
import SearchHistory from './SearchHistory'
import HotSearchList from './HotSearchList'
import SearchResultList from './SearchResultList'
import SearchSkeleton from './SearchSkeleton'
import { searchAll, getSearchHotList } from '@/api/search'
import { queryUsStocksList, favoriteAdd, favoriteDelete } from '@/api/us-trade'
import SearchInputCancel from '@/assets/icon/search/SearchInputCancel'
import SearchIcon from '@/assets/icon/search/SearchIcon'
import FavoriteCheck from '@/assets/icon/search/FavoriteCheck'
import FavoriteUnCheck from '@/assets/icon/search/FavoriteUnCheck'
const SEARCH_DELAY = 400
const HISTORY_STORAGE_KEY = 'search_history'
const MAX_HISTORY = 20

const SearchPanel = ({ visible, onClose, hintText = '', onItemPress, onInfoPress, onViewMore }) => {
    const insets = useSafeAreaInsets()
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]
    const { t } = useTranslation()
    const inputRef = useRef(null)
    const toastOpacity = useRef(new Animated.Value(0)).current
    const toastTimerRef = useRef(null)
    const [toastMsg, setToastMsg] = useState('')

    const showInlineToast = useCallback((message) => {
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
        setToastMsg(message)
        Animated.timing(toastOpacity, { toValue: 1, duration: 200, useNativeDriver: true }).start()
        toastTimerRef.current = setTimeout(() => {
            Animated.timing(toastOpacity, { toValue: 0, duration: 200, useNativeDriver: true }).start()
        }, 1500)
    }, [toastOpacity])

    const [searchText, setSearchText] = useState('')
    const [loading, setLoading] = useState(false)
    const [searchResults, setSearchResults] = useState(null)
    const [history, setHistory] = useState([])
    const [hotList, setHotList] = useState([])
    const [hotLoading, setHotLoading] = useState(false)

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
    const handleHotToggleFavorite = useCallback(async (item) => {
        const lockKey = item.symbol
        if (hotFavPendingRef.current.has(lockKey)) return
        hotFavPendingRef.current.add(lockKey)

        const wasCollected = item.is_collect === 1
        const newState = wasCollected ? 2 : 1

        setHotList((prev) =>
            prev.map((it) => (it.symbol === item.symbol ? { ...it, is_collect: newState } : it)),
        )

        try {
            if (wasCollected) {
                await favoriteDelete({ symbol: item.symbol, type: 1 })
                showInlineToast(t('trade_tutorials_tooltips_remove_from_favorites'))
            } else {
                await favoriteAdd({ symbol: item.symbol, type: 1 })
                showInlineToast(t('stonks_add_to_favorites'))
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
    }, [])

    const handleCancel = useCallback(() => {
        Keyboard.dismiss()
        setSearchText('')
        onClose?.()
    }, [onClose])

    const hasInput = searchText.trim().length > 0

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={false}
            onRequestClose={handleCancel}
        >
            <View
                style={{
                    flex: 1,
                    backgroundColor: colors.bgColor,
                    paddingTop: insets.top,
                    paddingBottom: insets.bottom,
                }}
            >
                <View
                    style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingHorizontal: 16,
                        paddingVertical: 8,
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
                            borderWidth: 1,
                            borderColor: colors.colorBorderLine,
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
                                marginLeft: 8,
                                fontSize: 14,
                                color: colors.colorText,
                                padding: 0,
                            }}
                            returnKeyType="search"
                        />
                        {hasInput && (
                            <TouchableOpacity hitSlop={8} onPress={() => setSearchText('')}>
                                <SearchInputCancel />
                            </TouchableOpacity>
                        )}
                    </View>
                    <TouchableOpacity onPress={handleCancel} style={{ marginLeft: 12 }}>
                        <Text style={{ fontSize: 15, color: colors.colorText }}>
                            {t('colisting_general_btn_cancel')}
                        </Text>
                    </TouchableOpacity>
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
                        onToast={showInlineToast}
                    />
                ) : hotLoading ? (
                    <SearchSkeleton />
                ) : (
                    <HotSearchList
                        data={hotList}
                        onItemPress={onItemPress}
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

                <Animated.View
                    pointerEvents="none"
                    style={{
                        position: 'absolute',
                        top: insets.top + 60,
                        left: 0,
                        right: 0,
                        alignItems: 'center',
                        opacity: toastOpacity,
                        zIndex: 999,
                    }}
                >
                    <View
                        style={{
                            paddingHorizontal: 16,
                            paddingVertical: 10,
                            borderRadius: 8,
                            backgroundColor: theme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.7)',
                        }}
                    >
                        <Text style={{ fontSize: 14, color: theme === 'dark' ? '#fff' : '#fff' }}>
                            {toastMsg}
                        </Text>
                    </View>
                </Animated.View>
            </View>
        </Modal>
    )
}

export default SearchPanel
