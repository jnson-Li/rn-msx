import React, { useState, useMemo, useCallback } from 'react'
import { View, Pressable, ScrollView, Text, StyleSheet } from 'react-native'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import OpeningCountdown from '@/components/OpeningCountdown'
import {
    ListOpeningCountdownProvider,
    resolveSearchStatusInfoRequestItem,
    useEnqueueOpeningCountdownOnExpire,
    useListOpeningCountdownContext,
} from '@/features/opening-countdown'
import { useMiniTickerQuoteMap } from '@/features/market/realtime/useMiniTickerQuoteMap'
import { useMarketWsQuoteEnabled } from '@/features/market/realtime/useMarketWsQuoteEnabled'
import {
    getSearchMiniTickerItemKey,
    normalizeSearchMiniTickerItem,
    normalizeSearchMiniTickerList,
    resolveSearchMiniTickerCategoryHint,
    resolveSearchProduct,
} from '@/features/market/realtime/searchMiniTicker'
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
import {
    isMiniTickerDashPlaceholder,
    MINI_TICKER_DASH,
} from '@/features/market/realtime/miniTickerUtils'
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

const TradingItem = ({
    item,
    keyword,
    category,
    quote,
    isWsQuoteEnabled = false,
    onPress,
    onToggleFavorite,
}) => {
    const { theme, priceColorConfig } = useSelector((state) => state.user)

    const colors = jsTheme[theme]
    const { i18n, t } = useTranslation()
    const language = i18n.resolvedLanguage ?? i18n.language
    const livePrice = quote?.price ?? quote?.lastPrice
    const liveChange = quote?.changePct ?? quote?.todaysChangePerc
    const isLivePriceDash = isMiniTickerDashPlaceholder(livePrice)
    const isLiveChangeDash = isMiniTickerDashPlaceholder(liveChange)
    // WS 命中后推什么展示什么（含 "--" / 价格为 0）；未命中回退 HTTP
    const price =
        isWsQuoteEnabled && quote != null
            ? isLivePriceDash
                ? MINI_TICKER_DASH
                : Number(livePrice ?? 0)
            : (item.price ?? livePrice)
    const change =
        isWsQuoteEnabled && quote != null && liveChange != null && liveChange !== ''
            ? isLiveChangeDash
                ? MINI_TICKER_DASH
                : Number(liveChange)
            : (item.chg_pct ?? Number(liveChange) ?? 0)
    const isChangeDash = isMiniTickerDashPlaceholder(change)
    const changeColor = isChangeDash
        ? colors.colorTextSubtle
        : change > 0
          ? priceColorConfig?.upColor || colors.colorTextUp
          : change < 0
            ? priceColorConfig?.downColor || colors.colorTextDown
            : colors.colorTextSubtle
    const changeText = isChangeDash
        ? '--%'
        : change > 0
          ? `+${Number(change).toFixed(2)}%`
          : change < 0
            ? `${Number(change).toFixed(2)}%`
            : '0.00%'
    const showFavorite = true
    const product =
        category === 'crypto'
            ? resolveSearchProduct(category, item)
            : (item.product ?? resolveSearchProduct(category, item))
    const symbolItem = { ...item, product }
    const activeCategoryKey =
        category === 'crypto' ? 'crypto' : category === 'contract' ? 'crypto_futures' : 'rwa'
    // 搜索「合约」分区：展示 symbol+sub_symbol，并一律打永续（不走行情共用规则）
    const isSearchContractSection = category === 'contract'
    const searchContractDisplaySymbol = (() => {
        const base = String(item?.symbol ?? '').trim()
        const quote = String(item?.sub_symbol || '')
            .replace('/', '')
            .trim()
        if (!base) return ''
        if (!quote) return base
        if (base.toUpperCase().endsWith(quote.toUpperCase())) return base
        return `${base}${quote}`
    })()
    const primarySymbol = isSearchContractSection
        ? searchContractDisplaySymbol
        : getMarketRowPrimarySymbol(symbolItem, activeCategoryKey)
    const subtitleText = getMarketRowSubtitle(symbolItem, language)
    const showUsdtSuffix = isSearchContractSection
        ? false
        : shouldShowMarketRowUsdtSuffix(symbolItem, activeCategoryKey)
    const showPerpetualTag = isSearchContractSection
        ? true
        : shouldShowMarketRowPerpetualTag(symbolItem, activeCategoryKey)
    const useStackedLayout = isSearchContractSection
        ? true
        : usesMarketRowStackedSymbolLayout(symbolItem, activeCategoryKey)
    const highlightColor = colors.colorTextGreenDeep
    const rowItem = useMemo(
        () =>
            normalizeSearchMiniTickerItem(item, category) || {
                ...item,
                __searchCategory: category,
            },
        [item, category],
    )
    const countdownCtx = useListOpeningCountdownContext()
    const { showCountdown: showOpeningCountdown, openTime: gateOpenTime } =
        countdownCtx?.getRowCountdownState?.(rowItem) ?? {
            showCountdown: false,
            openTime: undefined,
        }
    useEnqueueOpeningCountdownOnExpire({
        enabled: !!showOpeningCountdown,
        openTime: gateOpenTime,
        item: rowItem,
        enqueueExpired: countdownCtx?.enqueueExpired,
    })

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
            <View
                style={tradingItemStyles.symbolStack}
                className="flex flex-col justify-start gap-1"
            >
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
            onPress={() => {
                const enriched = countdownCtx?.enrichItemForNavigation?.(rowItem) ?? rowItem
                onPress?.({
                    ...item,
                    openStatus: enriched.openStatus ?? enriched.open_status ?? item.openStatus,
                    open_status: enriched.open_status ?? enriched.openStatus ?? item.open_status,
                })
            }}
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
            {showOpeningCountdown ? (
                <View style={{ marginRight: showFavorite ? 12 : 0 }}>
                    <OpeningCountdown targetTimestamp={gateOpenTime} />
                </View>
            ) : (
                <View style={{ alignItems: 'flex-end', marginRight: showFavorite ? 12 : 0 }}>
                    <AppText
                        style={{ fontSize: 14, fontWeight: '500', color: colors.colorText }}
                        fontFamily="medium"
                        useFontForAllLanguages
                    >
                        ${formatNumberWithCommasFixed2(price, '--')}
                    </AppText>
                    <AppText
                        style={{ fontSize: 12, color: changeColor, marginTop: 2 }}
                        fontFamily="regular"
                        useFontForAllLanguages
                    >
                        {changeText}
                    </AppText>
                </View>
            )}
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
    if (category === 'crypto') return 5

    const product = Number(item?.product)
    if (product === 1) return 1
    if (product === 2) return 2
    if (product === 3) return 3
    if (product === 5) return 5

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
    enabled = true,
}) => {
    const [activeTab, setActiveTab] = useState('all')
    const dispatch = useDispatch()
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]
    const isWsQuoteEnabled = useMarketWsQuoteEnabled()

    const isAllTab = activeTab === 'all'

    const rwaQuoteItems = useMemo(
        () => normalizeSearchMiniTickerList(searchResults?.rwa, 'rwa'),
        [searchResults?.rwa],
    )
    const cryptoQuoteItems = useMemo(
        () => normalizeSearchMiniTickerList(searchResults?.crypto, 'crypto'),
        [searchResults?.crypto],
    )
    const contractQuoteItems = useMemo(
        () => normalizeSearchMiniTickerList(searchResults?.contract, 'contract'),
        [searchResults?.contract],
    )

    const allTradingItems = useMemo(
        () => [...rwaQuoteItems, ...cryptoQuoteItems, ...contractQuoteItems],
        [rwaQuoteItems, cryptoQuoteItems, contractQuoteItems],
    )

    const rwaQuoteMap = useMiniTickerQuoteMap(
        rwaQuoteItems,
        getSearchMiniTickerItemKey,
        isWsQuoteEnabled,
        resolveSearchMiniTickerCategoryHint('rwa'),
    )
    const cryptoQuoteMap = useMiniTickerQuoteMap(
        cryptoQuoteItems,
        getSearchMiniTickerItemKey,
        isWsQuoteEnabled,
        resolveSearchMiniTickerCategoryHint('crypto'),
    )
    const contractQuoteMap = useMiniTickerQuoteMap(
        contractQuoteItems,
        getSearchMiniTickerItemKey,
        isWsQuoteEnabled,
        resolveSearchMiniTickerCategoryHint('contract'),
    )

    const quoteMapByCategory = useMemo(
        () => ({
            rwa: rwaQuoteMap,
            crypto: cryptoQuoteMap,
            contract: contractQuoteMap,
        }),
        [rwaQuoteMap, cryptoQuoteMap, contractQuoteMap],
    )

    const mergedQuoteMap = useMemo(
        () => ({
            ...rwaQuoteMap,
            ...cryptoQuoteMap,
            ...contractQuoteMap,
        }),
        [rwaQuoteMap, cryptoQuoteMap, contractQuoteMap],
    )

    const resolveRequestItem = useCallback(
        ({ item }) =>
            resolveSearchStatusInfoRequestItem({
                scene: 'all',
                category: item?.__searchCategory,
                item,
            }),
        [],
    )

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
                    const response = await favoriteDelete({ symbol, type })
                    if (response?.extra?.code !== 0) {
                        throw new Error(response?.extra?.msg || t('commonall_error_toast'))
                    }
                    onToast?.(t('trade_tutorials_tooltips_remove_from_favorites'))
                } else {
                    const response = await favoriteAdd({ symbol, type })
                    if (response?.extra?.code !== 0) {
                        throw new Error(response?.extra?.msg || t('commonall_error_toast'))
                    }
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
                onToast?.(e?.message || t('commonall_error_toast'), 'error')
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
    return (
        <ListOpeningCountdownProvider
            mainTabKey="search"
            categoryKey={activeTab}
            quoteMap={mergedQuoteMap}
            getItemKey={getSearchMiniTickerItemKey}
            items={allTradingItems}
            enabled={enabled}
            resolveRequestItem={resolveRequestItem}
        >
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
                                                isWsQuoteEnabled={isWsQuoteEnabled}
                                                quote={
                                                    quoteMapByCategory[key]?.[
                                                        getSearchMiniTickerItemKey(
                                                            normalizeSearchMiniTickerItem(
                                                                item,
                                                                key,
                                                            ) || item,
                                                        )
                                                    ]
                                                }
                                                onPress={(navItem) =>
                                                    onItemPress?.(navItem ?? item, key)
                                                }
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
        </ListOpeningCountdownProvider>
    )
}

export default SearchResultList
