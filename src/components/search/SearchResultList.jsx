import React, { useState, useMemo, useCallback } from 'react'
import { View, Pressable, ScrollView, Text, StyleSheet } from 'react-native'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import Blurred3DBadge from '@/components/Blurred3DImage'
import { favoriteAdd, favoriteDelete } from '@/api/us-trade'
import {
    addFavoriteSymbols,
    bumpFavoritesVersion,
    bumpFavoriteSilentRefreshVersion,
    removeFavoriteSymbol,
} from '@/store/slices/favorite-slice'
import { updateMarketFavoriteStatus } from '@/store/slices/market-data-slice'
import dayjs from 'dayjs'
import SearchResultEmpty from '@/assets/icon/search/SearchResultEmpty'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'
import FavoriteIcon from '@/assets/icon/FavoriteIcon'
import {
    getItemProduct,
    getMarketRowPrimarySymbol,
    getMarketRowSubtitle,
    shouldShowMarketRowPerpetualTag,
    shouldShowMarketRowUsdtSuffix,
    usesMarketRowStackedSymbolLayout,
} from '@/utils/marketRowSymbolDisplay'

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

const scaleUp = (size) => proportionalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

const resolveSearchActiveCategoryKey = (category) => {
    if (category === 'crypto') return 'crypto'
    return 'all'
}

const tradingItemStyles = StyleSheet.create({
    symbolStack: {
        alignSelf: 'stretch',
        width: '100%',
    },
    symbolNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-start',
        alignSelf: 'stretch',
        width: '100%',
    },
    symbolPrimaryText: {
        flexShrink: 1,
        minWidth: 0,
    },
    symbolText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
    },
    symbolText12: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
    },
    suffixText: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(20),
    },
    badge: {
        marginLeft: scaleUp(6),
        paddingHorizontal: scaleUp(5),
        paddingVertical: 2,
        borderRadius: scaleUp(4),
    },
})

const HighlightText = ({ text, keyword, style, highlightColor, numberOfLines }) => {
    if (!keyword || !text) {
        return (
            <AppText
                style={style}
                fontFamily="medium"
                numberOfLines={numberOfLines}
                ellipsizeMode="tail"
                useFontForAllLanguages
            >
                {text}
            </AppText>
        )
    }
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const regex = new RegExp(`(${escaped})`, 'gi')
    const parts = String(text).split(regex)
    return (
        <AppText
            style={style}
            fontFamily="medium"
            numberOfLines={numberOfLines}
            ellipsizeMode="tail"
            useFontForAllLanguages
        >
            {parts.map((part, i) =>
                regex.test(part) ? (
                    <AppText
                        key={i}
                        style={{ color: highlightColor }}
                        fontFamily="medium"
                        useFontForAllLanguages
                    >
                        {part}
                    </AppText>
                ) : (
                    part
                ),
            )}
        </AppText>
    )
}

const HighlightLabel = ({ text, keyword, highlightColor, style, className, numberOfLines }) => (
    <HighlightText
        text={text}
        keyword={keyword}
        style={style}
        highlightColor={highlightColor}
        numberOfLines={numberOfLines}
    />
)

const CategoryTab = ({ activeKey, onTabChange }) => {
    const { theme, priceColorConfig } = useSelector((state) => state.user)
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
                        <View key={tab.key} style={{ marginRight: 24, alignItems: 'center' }}>
                            <Pressable
                                onPress={() => onTabChange(tab.key)}
                                style={{ paddingTop: 12, paddingBottom: 12, alignItems: 'center' }}
                            >
                                <Text
                                    style={{
                                        fontSize: 16,
                                        fontWeight: '600',
                                        color: isActive ? colors.colorText : colors.colorTextSubtle,
                                    }}
                                    // fontFamily={isActive ? 'semibold' : 'regular'}
                                >
                                    {t(tab.labelKey)}
                                </Text>
                            </Pressable>
                            {isActive && (
                                <View
                                    style={{
                                        position: 'absolute',
                                        bottom: -1,
                                        width: 20,
                                        height: 3,
                                        backgroundColor: colors.colorText,
                                        zIndex: 1,
                                    }}
                                />
                            )}
                        </View>
                    )
                })}
            </ScrollView>
            <View style={{ height: 1, backgroundColor: colors.colorBorderLine }} />
        </View>
    )
}

const TradingItem = ({ item, keyword, category, onPress, onToggleFavorite }) => {
    const { theme, priceColorConfig } = useSelector((state) => state.user)

    const colors = jsTheme[theme]
    const { i18n, t } = useTranslation()
    const language = i18n.resolvedLanguage ?? i18n.language
    const change = item.chg_pct ?? 0
    const changeColor =
        change > 0
            ? priceColorConfig?.upColor || colors.colorTextUp
            : change < 0
              ? priceColorConfig?.downColor || colors.colorTextDown
              : colors.colorTextSubtle
    const changeText =
        change > 0 ? `+${change.toFixed(2)}%` : change < 0 ? `${change.toFixed(2)}%` : '0.00%'
    const showFavorite = category !== 'crypto'
    const product = item.product ?? (category === 'crypto' ? 3 : category === 'contract' ? 2 : 1)
    const symbolItem = { ...item, product: getItemProduct({ ...item, product }) }
    const activeCategoryKey = resolveSearchActiveCategoryKey(category)
    const primarySymbol = getMarketRowPrimarySymbol(symbolItem, activeCategoryKey)
    const subtitleText = getMarketRowSubtitle(symbolItem, language)
    const showUsdtSuffix = shouldShowMarketRowUsdtSuffix(symbolItem, activeCategoryKey)
    const showPerpetualTag = shouldShowMarketRowPerpetualTag(symbolItem, activeCategoryKey)
    const useStackedLayout = usesMarketRowStackedSymbolLayout(symbolItem)
    const highlightColor = colors.colorTextGreenDeep

    const renderSymbolBlock = () => {
        if (!useStackedLayout) {
            return (
                <HighlightLabel
                    text={String(item.symbol ?? '')}
                    keyword={keyword}
                    highlightColor={highlightColor}
                    style={[
                        tradingItemStyles.symbolText,
                        tradingItemStyles.symbolPrimaryText,
                        { color: colors.colorText },
                    ]}
                    numberOfLines={1}
                />
            )
        }

        return (
            <View style={tradingItemStyles.symbolStack} className="flex flex-col justify-start gap-1">
                <View style={tradingItemStyles.symbolNameRow}>
                    <HighlightLabel
                        text={primarySymbol}
                        keyword={keyword}
                        highlightColor={highlightColor}
                        style={[
                            tradingItemStyles.symbolText,
                            tradingItemStyles.symbolPrimaryText,
                            { color: colors.colorText },
                        ]}
                        numberOfLines={1}
                    />
                    {showUsdtSuffix ? (
                        <AppText
                            style={tradingItemStyles.suffixText}
                            className="font-[500] ml-1 text-[--color-text-subtle]"
                            fontFamily="medium"
                            useFontForAllLanguages
                        >
                            / USDT
                        </AppText>
                    ) : null}
                    {showPerpetualTag ? (
                        <View
                            style={tradingItemStyles.badge}
                            className="bg-[--color-bg-perpetual-t16]"
                        >
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text-perpetual]"
                                style={{
                                    fontSize: scaleUpFont(11),
                                    lineHeight: scaleUpFont(14),
                                }}
                            >
                                {t('search_contract_perp')}
                            </AppText>
                        </View>
                    ) : null}
                </View>
                {subtitleText ? (
                    <HighlightLabel
                        text={subtitleText}
                        keyword={keyword}
                        highlightColor={highlightColor}
                        style={[
                            tradingItemStyles.symbolText12,
                            tradingItemStyles.symbolPrimaryText,
                            { color: colors.colorTextSubtle },
                        ]}
                        numberOfLines={1}
                    />
                ) : null}
            </View>
        )
    }

    return (
        <Pressable
            onPress={() => onPress?.(item)}
            style={{
                flexDirection: 'row',
                alignItems: 'center',
                minHeight: 56,
                paddingVertical: 7,
                paddingHorizontal: 16,
            }}
        >
            <View
                className="items-center justify-center"
                style={{ width: 32, height: 32, borderRadius: 999, overflow: 'visible' }}
            >
                <Blurred3DBadge
                    src={item.icons}
                    symbol={item.symbol}
                    product={symbolItem.product}
                    containerSize={30}
                    size={30}
                    circular
                />
            </View>
            <View style={{ flex: 1, marginLeft: 10, minWidth: 0 }}>{renderSymbolBlock()}</View>
            <View style={{ alignItems: 'flex-end', marginRight: showFavorite ? 12 : 0 }}>
                <AppText
                    style={{ fontSize: 14, fontWeight: '500', color: colors.colorText }}
                    fontFamily="medium"
                    useFontForAllLanguages
                >
                    ${formatNumberWithCommasFixed2(item.price, '--')}
                </AppText>
                <AppText
                    style={{ fontSize: 12, color: changeColor, marginTop: 2 }}
                    fontFamily="regular"
                    useFontForAllLanguages
                >
                    {changeText}
                </AppText>
            </View>
            {showFavorite && (
                <Pressable hitSlop={8} onPress={() => onToggleFavorite?.(item, category)}>
                    <FavoriteIcon isCheck={item.is_collect === 1} />
                </Pressable>
            )}
        </Pressable>
    )
}

const InfoItem = ({ item, keyword, onPress }) => {
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]
    const timeStr = item.ctime ? dayjs(item.ctime).format('YYYY-MM-DD HH:mm') : ''

    return (
        <Pressable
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
                <AppText
                    style={{ fontSize: 12, color: colors.colorTextSubtle, marginTop: 4 }}
                    fontFamily="regular"
                    useFontForAllLanguages
                >
                    {timeStr}
                </AppText>
            ) : null}
        </Pressable>
    )
}

const CategorySection = ({ title, children, onViewMore, showViewMore }) => {
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]
    const { t } = useTranslation()

    return (
        <View style={{ marginBottom: 8 }}>
            <AppText
                style={{
                    fontSize: 16,
                    fontWeight: '500',
                    color: colors.colorText,
                    paddingHorizontal: 16,
                    paddingTop: 12,
                    paddingBottom: 8,
                }}
                fontFamily="medium"
            >
                {title}
            </AppText>
            {children}
            {showViewMore && (
                <AppButton
                    className="rounded-full"
                    style={{ height: 44, marginHorizontal: 16, marginTop: 8, marginBottom: 4 }}
                    textStyle={{ fontSize: 15 }}
                    onPress={onViewMore}
                    type="gray"
                >
                    {t('commonall_text_btn_view_more')}
                </AppButton>
            )}
        </View>
    )
}

const TRADING_KEYS = new Set(['rwa', 'crypto', 'contract'])
const INFO_KEYS = new Set(['m_point', 'notice'])
const ALL_SECTION_KEYS = ['rwa', 'crypto', 'contract', 'm_point', 'notice']
const ALL_TAB_LIMIT = 3

const normalizeFavoriteSymbol = (symbol = '') => String(symbol).replace(/\.M$/i, '')
const buildFavoriteSymbol = (item, type) => {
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
const resolveFavoriteType = (item, category) => {
    const product = Number(item?.product)
    if (product === 1) return 1
    if (product === 2) return 2
    if (product === 3) return 3

    if (category === 'rwa') return 1
    if (category === 'contract') {
        const isRwaContract =
            item?.type == 1 || item?.coType == 1 || /\.M$/i.test(item?.symbol || '')
        return isRwaContract ? 2 : 3
    }
    return null
}
const favoritePendingSet = new Set()

const SearchResultList = ({
    searchText = '',
    searchResults,
    onItemPress,
    onInfoPress,
    onViewMore,
    onSearchResultsChange,
    onToast,
    onRequireLogin,
}) => {
    const [activeTab, setActiveTab] = useState('all')
    const dispatch = useDispatch()
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]

    const isAllTab = activeTab === 'all'

    const updateCollectState = useCallback(
        (category, symbol, isCollect) => {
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
        },
        [onSearchResultsChange],
    )

    const doToggleFavorite = useCallback(
        async (item, category) => {
            const type = resolveFavoriteType(item, category)
            if (!type) return
            const symbol = buildFavoriteSymbol(item, type)
            if (!symbol) return

            const lockKey = `${category}_${symbol}`
            if (favoritePendingSet.has(lockKey)) return
            favoritePendingSet.add(lockKey)

            const wasCollected = item.is_collect === 1
            const newState = wasCollected ? 2 : 1

            updateCollectState(category, item.symbol, newState)
            dispatch(
                updateMarketFavoriteStatus({
                    symbol,
                    product: type,
                    isFavorite: !wasCollected,
                }),
            )
            dispatch(bumpFavoriteSilentRefreshVersion())
            dispatch(bumpFavoritesVersion())
            if (wasCollected) {
                dispatch(removeFavoriteSymbol(symbol))
            } else {
                dispatch(addFavoriteSymbols([symbol]))
            }

            try {
                if (wasCollected) {
                    await favoriteDelete({ symbol, type })
                    onToast?.(t('trade_tutorials_tooltips_remove_from_favorites'))
                } else {
                    await favoriteAdd({ symbol, type })
                    onToast?.(t('stonks_add_to_favorites'))
                }
            } catch (e) {
                updateCollectState(category, item.symbol, wasCollected ? 1 : 2)
                dispatch(
                    updateMarketFavoriteStatus({
                        symbol,
                        product: type,
                        isFavorite: wasCollected,
                    }),
                )
                dispatch(bumpFavoriteSilentRefreshVersion())
                dispatch(bumpFavoritesVersion())
                if (wasCollected) {
                    dispatch(addFavoriteSymbols([symbol]))
                } else {
                    dispatch(removeFavoriteSymbol(symbol))
                }
                console.warn('[search] toggle favorite failed:', e)
            } finally {
                favoritePendingSet.delete(lockKey)
            }
        },
        [dispatch, updateCollectState, onToast, t],
    )

    const handleToggleFavorite = useCallback(
        (item, category) => {
            if (onRequireLogin) {
                onRequireLogin(() => doToggleFavorite(item, category))
            } else {
                doToggleFavorite(item, category)
            }
        },
        [onRequireLogin, doToggleFavorite],
    )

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
    // console.log('[search] sections >', sections[0].items)
    return (
        <View style={{ flex: 1 }}>
            <CategoryTab activeKey={activeTab} onTabChange={setActiveTab} />
            {isEmpty ? (
                <View style={{ flex: 1, alignItems: 'center', paddingTop: 150 }}>
                    <SearchResultEmpty />
                    <AppText
                        style={{ fontSize: 14, color: colors.colorTextSubtle, marginTop: 22 }}
                        fontFamily="regular"
                    >
                        {t('search_no_results')}
                    </AppText>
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
