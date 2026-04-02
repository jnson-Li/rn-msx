import React, { useState, useMemo, useCallback } from 'react'
import { View, Text, TouchableOpacity, ScrollView } from 'react-native'
import { Image } from 'expo-image'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import FavoriteIcon from '@/assets/icon/FavoriteIcon'
import { favoriteAdd, favoriteDelete } from '@/api/us-trade'
import dayjs from 'dayjs'

const TABS = [
    { key: 'all', labelKey: 'search_tab_all' },
    { key: 'rwa', labelKey: 'search_tab_rwa' },
    { key: 'crypto', labelKey: 'search_tab_crypto' },
    { key: 'contract', labelKey: 'search_tab_contract' },
    { key: 'm_point', labelKey: 'search_tab_m_point' },
    { key: 'notice', labelKey: 'search_tab_notice' },
]

const SECTION_TITLE_KEY = {
    rwa: 'search_tab_rwa',
    crypto: 'search_tab_crypto',
    contract: 'search_tab_contract',
    m_point: 'search_tab_m_point',
    notice: 'search_tab_notice',
}

const HighlightText = ({ text, keyword, style, highlightColor }) => {
    if (!keyword || !text) return <Text style={style}>{text}</Text>
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const regex = new RegExp(`(${escaped})`, 'gi')
    const parts = String(text).split(regex)
    return (
        <Text style={style}>
            {parts.map((part, i) =>
                regex.test(part) ? (
                    <Text key={i} style={{ color: highlightColor }}>
                        {part}
                    </Text>
                ) : (
                    part
                ),
            )}
        </Text>
    )
}

const CategoryTab = ({ activeKey, onTabChange }) => {
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]
    const { t } = useTranslation()

    return (
        <View>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ flexDirection: 'row', paddingHorizontal: 16 }}
                style={{ flexGrow: 0 }}
            >
                {TABS.map((tab) => {
                    const isActive = tab.key === activeKey
                    return (
                        <TouchableOpacity
                            key={tab.key}
                            activeOpacity={0.7}
                            onPress={() => onTabChange(tab.key)}
                            style={{
                                paddingHorizontal: 12,
                                paddingTop: 12,
                                paddingBottom: 12,
                                alignItems: 'center',
                                position: 'relative',
                            }}
                        >
                            <Text
                                style={{
                                    fontSize: 14,
                                    fontWeight: isActive ? '600' : '400',
                                    color: isActive ? colors.colorText : colors.colorTextSubtle,
                                }}
                            >
                                {t(tab.labelKey)}
                            </Text>
                            {isActive && (
                                <View
                                    style={{
                                        position: 'absolute',
                                        bottom: 0,
                                        width: 20,
                                        height: 3,
                                        borderRadius: 1.5,
                                        backgroundColor: colors.colorText,
                                    }}
                                />
                            )}
                        </TouchableOpacity>
                    )
                })}
            </ScrollView>
            <View style={{ height: 1, backgroundColor: colors.colorBorderLine }} />
        </View>
    )
}

const ContractTag = () => {
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]
    const { t } = useTranslation()
    return (
        <View
            style={{
                marginLeft: 6,
                paddingHorizontal: 6,
                paddingVertical: 2,
                borderRadius: 4,
                backgroundColor: theme === 'dark' ? 'rgba(255,165,0,0.15)' : 'rgba(255,165,0,0.12)',
            }}
        >
            <Text style={{ fontSize: 10, fontWeight: '500', color: '#FF8C00' }}>
                {t('search_contract_perp')}
            </Text>
        </View>
    )
}

const TradingItem = ({ item, keyword, category, onPress, onToggleFavorite }) => {
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]
    const change = item.chg_pct ?? 0
    const changeColor =
        change > 0 ? colors.colorTextUp : change < 0 ? colors.colorTextDown : colors.colorTextSubtle
    const changeText =
        change > 0 ? `+${change.toFixed(2)}%` : change < 0 ? `${change.toFixed(2)}%` : '0.00%'
    const quote = item.sub_symbol || 'USDT'
    const showFavorite = category !== 'crypto'
    const isContract = category === 'contract'

    return (
        <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => onPress?.(item)}
            style={{
                flexDirection: 'row',
                alignItems: 'center',
                height: 56,
                paddingHorizontal: 16,
            }}
        >
            {item.icon ? (
                <Image
                    source={{ uri: item.icon }}
                    style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: colors.colorBackgroundPrimary50,
                    }}
                />
            ) : (
                <View
                    style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: colors.colorBackgroundPrimary50,
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <Text style={{ fontSize: 12, fontWeight: '600', color: colors.colorTextSubtle }}>
                        {item.symbol?.charAt(0)}
                    </Text>
                </View>
            )}
            <View style={{ flex: 1, marginLeft: 10, flexDirection: 'row', alignItems: 'center' }}>
                {isContract ? (
                    <>
                        <HighlightText
                            text={item.type == 1 || item.coType == 1
                                ? `${item.symbol.replace(/\.M$/i, '')}-USD`
                                : `${item.symbol.replace(/\.M$/i, '')}${item.sub_symbol || ''}`}
                            keyword={keyword}
                            style={{ fontSize: 14, fontWeight: '600', color: colors.colorText }}
                            highlightColor={colors.colorTextGreenDeep}
                        />
                        <ContractTag />
                    </>
                ) : (
                    <>
                        <HighlightText
                            text={item.symbol}
                            keyword={keyword}
                            style={{ fontSize: 14, fontWeight: '600', color: colors.colorText }}
                            highlightColor={colors.colorTextGreenDeep}
                        />
                        <Text style={{ fontSize: 12, fontWeight: '400', color: colors.colorTextSubtle, marginLeft: 2 }}>
                            /{quote}
                        </Text>
                    </>
                )}
            </View>
            <View style={{ alignItems: 'flex-end', marginRight: showFavorite ? 12 : 0 }}>
                <Text style={{ fontSize: 14, fontWeight: '500', color: colors.colorText }}>
                    ${item.price}
                </Text>
                <Text style={{ fontSize: 12, color: changeColor, marginTop: 2 }}>{changeText}</Text>
            </View>
            {showFavorite && (
                <TouchableOpacity hitSlop={8} onPress={() => onToggleFavorite?.(item, category)}>
                    <FavoriteIcon
                        size={18}
                        borderColor={item.is_collect === 1 ? colors.colorTextWarning : colors.colorIconSubtleWeak}
                        fillColor={item.is_collect === 1 ? colors.colorTextWarning : 'transparent'}
                    />
                </TouchableOpacity>
            )}
        </TouchableOpacity>
    )
}

const InfoItem = ({ item, keyword, onPress }) => {
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]
    const timeStr = item.ctime ? dayjs(item.ctime).format('YYYY-MM-DD HH:mm') : ''

    return (
        <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => onPress?.(item)}
            style={{ paddingHorizontal: 16, paddingVertical: 10 }}
        >
            <HighlightText
                text={item.content}
                keyword={keyword}
                style={{ fontSize: 14, fontWeight: '500', color: colors.colorText }}
                highlightColor={colors.colorTextGreenDeep}
            />
            {timeStr ? (
                <Text style={{ fontSize: 12, color: colors.colorTextSubtle, marginTop: 4 }}>
                    {timeStr}
                </Text>
            ) : null}
        </TouchableOpacity>
    )
}

const CategorySection = ({ title, children, onViewMore, showViewMore }) => {
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]
    const { t } = useTranslation()

    return (
        <View style={{ marginBottom: 8 }}>
            <Text
                style={{
                    fontSize: 14,
                    fontWeight: '600',
                    color: colors.colorText,
                    paddingHorizontal: 16,
                    paddingTop: 12,
                    paddingBottom: 8,
                }}
            >
                {title}
            </Text>
            {children}
            {showViewMore && (
                <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={onViewMore}
                    style={{
                        marginHorizontal: 16,
                        marginTop: 8,
                        marginBottom: 4,
                        paddingVertical: 10,
                        paddingHorizontal: 6,
                        borderRadius: 8,
                        backgroundColor: colors.colorBgRh,
                        alignItems: 'center',
                    }}
                >
                    <Text style={{ fontSize: 14, color: colors.colorText }}>
                        {t('commonall_text_btn_view_more')}
                    </Text>
                </TouchableOpacity>
            )}
        </View>
    )
}

const TRADING_KEYS = new Set(['rwa', 'crypto', 'contract'])
const INFO_KEYS = new Set(['m_point', 'notice'])
const ALL_SECTION_KEYS = ['rwa', 'crypto', 'contract', 'm_point', 'notice']
const ALL_TAB_LIMIT = 3

const FAVORITE_TYPE_MAP = { rwa: 1, contract: 2 }
const favoritePendingSet = new Set()

const SearchResultList = ({
    searchText = '',
    searchResults,
    onItemPress,
    onInfoPress,
    onViewMore,
    onSearchResultsChange,
}) => {
    const [activeTab, setActiveTab] = useState('all')
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]

    const isAllTab = activeTab === 'all'

    const updateCollectState = useCallback((category, symbol, isCollect) => {
        if (!onSearchResultsChange) return
        onSearchResultsChange((prev) => {
            if (!prev?.[category]) return prev
            return {
                ...prev,
                [category]: prev[category].map((it) =>
                    it.symbol === symbol ? { ...it, is_collect: isCollect } : it,
                ),
            }
        })
    }, [onSearchResultsChange])

    const handleToggleFavorite = useCallback(async (item, category) => {
        const type = FAVORITE_TYPE_MAP[category]
        if (!type) return

        const lockKey = `${category}_${item.symbol}`
        if (favoritePendingSet.has(lockKey)) return
        favoritePendingSet.add(lockKey)

        const wasCollected = item.is_collect === 1
        const newState = wasCollected ? 2 : 1

        updateCollectState(category, item.symbol, newState)

        try {
            if (wasCollected) {
                await favoriteDelete({ symbol: item.symbol, type })
            } else {
                await favoriteAdd({ symbol: item.symbol, type })
            }
        } catch (e) {
            updateCollectState(category, item.symbol, wasCollected ? 1 : 2)
            console.warn('[search] toggle favorite failed:', e)
        } finally {
            favoritePendingSet.delete(lockKey)
        }
    }, [updateCollectState])

    const sections = useMemo(() => {
        if (!searchResults) return []
        const keys = isAllTab ? ALL_SECTION_KEYS : [activeTab]
        return keys
            .filter((k) => searchResults[k]?.length > 0)
            .map((k) => {
                const items = searchResults[k]
                const displayItems = isAllTab ? items.slice(0, ALL_TAB_LIMIT) : items
                const hasMore = isAllTab && items.length > ALL_TAB_LIMIT
                return { key: k, items: displayItems, hasMore, total: items.length }
            })
    }, [searchResults, activeTab, isAllTab])

    if (!searchResults) return null

    const isEmpty = sections.length === 0

    return (
        <View style={{ flex: 1 }}>
            <CategoryTab activeKey={activeTab} onTabChange={setActiveTab} />
            {isEmpty ? (
                <View style={{ flex: 1, alignItems: 'center', paddingTop: 80 }}>
                    <Text style={{ fontSize: 14, color: colors.colorTextSubtle }}>
                        {t('search_no_results')}
                    </Text>
                </View>
            ) : (
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: 20 }}
                >
                    {sections.map(({ key, items, hasMore }) => {
                        const titleKey = SECTION_TITLE_KEY[key]
                        const isTrading = TRADING_KEYS.has(key)

                        return (
                            <CategorySection
                                key={key}
                                title={t(titleKey)}
                                showViewMore={hasMore}
                                onViewMore={() => {
                                    if (onViewMore) {
                                        onViewMore(key)
                                    } else {
                                        setActiveTab(key)
                                    }
                                }}
                            >
                                {items.map((item, idx) =>
                                    isTrading ? (
                                        <TradingItem
                                            key={`${key}-${item.symbol}-${idx}`}
                                            item={item}
                                            keyword={searchText}
                                            category={key}
                                            onPress={() => onItemPress?.(item, key)}
                                            onToggleFavorite={handleToggleFavorite}
                                        />
                                    ) : (
                                        <InfoItem
                                            key={`${key}-${item.id}`}
                                            item={item}
                                            keyword={searchText}
                                            onPress={() => onInfoPress?.(item, key)}
                                        />
                                    ),
                                )}
                            </CategorySection>
                        )
                    })}
                </ScrollView>
            )}
        </View>
    )
}

export default SearchResultList
