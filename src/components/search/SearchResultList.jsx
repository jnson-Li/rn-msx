import React, { useState, useMemo, useCallback } from 'react'
import { View, Pressable, ScrollView, Text } from 'react-native'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import Blurred3DBadge from '@/components/Blurred3DImage'
import FavoriteCheck from '@/assets/icon/search/FavoriteCheck'
import FavoriteUnCheck from '@/assets/icon/search/FavoriteUnCheck'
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
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'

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
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)
const CHINESE_NAME_MAX_WIDTH = 7

const getCharacterDisplayWidth = (character) => {
    const codePoint = character.codePointAt(0) ?? 0

    if (
        (codePoint >= 0x1100 && codePoint <= 0x11ff) ||
        (codePoint >= 0x2e80 && codePoint <= 0xa4cf) ||
        (codePoint >= 0xac00 && codePoint <= 0xd7a3) ||
        (codePoint >= 0xf900 && codePoint <= 0xfaff) ||
        (codePoint >= 0xfe10 && codePoint <= 0xfe19) ||
        (codePoint >= 0xfe30 && codePoint <= 0xfe6f) ||
        (codePoint >= 0xff00 && codePoint <= 0xff60) ||
        (codePoint >= 0xffe0 && codePoint <= 0xffe6)
    ) {
        return 1
    }

    return 0.5
}

const truncateByChineseCharacterWidth = (value, maxWidth = CHINESE_NAME_MAX_WIDTH) => {
    if (!value) return value

    let width = 0
    let result = ''

    for (const character of Array.from(value)) {
        const nextWidth = width + getCharacterDisplayWidth(character)

        if (nextWidth > maxWidth) {
            return `${result}...`
        }

        width = nextWidth
        result += character
    }

    return value
}

const HighlightText = ({ text, keyword, style, highlightColor }) => {
    if (!keyword || !text) {
        return (
            <AppText style={style} fontFamily="regular" useFontForAllLanguages>
                {text}
            </AppText>
        )
    }
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const regex = new RegExp(`(${escaped})`, 'gi')
    const parts = String(text).split(regex)
    return (
        <AppText style={style} fontFamily="regular" useFontForAllLanguages>
            {parts.map((part, i) =>
                regex.test(part) ? (
                    <AppText
                        key={i}
                        style={{ color: highlightColor }}
                        fontFamily="regular"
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
                                        borderRadius: 1.5,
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
            <AppText
                style={{ fontSize: 10, fontWeight: '500', color: '#FF8C00' }}
                fontFamily="medium"
            >
                {t('search_contract_perp')}
            </AppText>
        </View>
    )
}

const TradingItem = ({ item, keyword, category, onPress, onToggleFavorite }) => {
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]
    const { i18n } = useTranslation()
    const language = i18n.resolvedLanguage ?? i18n.language
    const change = item.chg_pct ?? 0
    const changeColor =
        change > 0 ? colors.colorTextUp : change < 0 ? colors.colorTextDown : colors.colorTextSubtle
    const changeText =
        change > 0 ? `+${change.toFixed(2)}%` : change < 0 ? `${change.toFixed(2)}%` : '0.00%'
    const quote = item.sub_symbol || 'USDT'
    const showFavorite = category !== 'crypto'
    const isContract = category === 'contract'
    const product = item.product ?? (category === 'crypto' ? 3 : category === 'contract' ? 2 : 1)
    const nameZhDisplay = truncateByChineseCharacterWidth(item.nameZh)
    const hasNameZh = Boolean(item.nameZh)
    const shouldShowNameZh =
        hasNameZh && language === 'zh' && category !== 'contract' && category !== 'crypto'

    return (
        <Pressable
            onPress={() => onPress?.(item)}
            style={{
                flexDirection: 'row',
                alignItems: 'center',
                height: 56,
                paddingHorizontal: 16,
            }}
        >
            <View
                className="items-center justify-center bg-[--color-background-primary100]"
                style={{ width: 32, height: 32, borderRadius: 999, overflow: 'visible' }}
            >
                <Blurred3DBadge
                    src={item.icon}
                    symbol={item.symbol}
                    product={product}
                    containerSize={30}
                    size={22}
                />
            </View>
            <View style={{ flex: 1, marginLeft: 10, flexDirection: 'row', alignItems: 'center' }}>
                {isContract ? (
                    <>
                        <HighlightText
                            text={
                                item.type == 1 || item.coType == 1
                                    ? `${item.symbol.replace(/\.M$/i, '')}-USD`
                                    : `${item.symbol.replace(/\.M$/i, '')}${item.sub_symbol || ''}`
                            }
                            keyword={keyword}
                            style={{ fontSize: 14, fontWeight: '600', color: colors.colorText }}
                            highlightColor={colors.colorTextGreenDeep}
                        />
                        <ContractTag />
                    </>
                ) : (
                    <>
                        {shouldShowNameZh ? (
                            <View>
                                <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                                    <AppText
                                        style={{
                                            fontSize: 14,
                                            fontWeight: '600',
                                            color: colors.colorText,
                                        }}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {nameZhDisplay}
                                    </AppText>
                                    <AppText
                                        style={{
                                            fontSize: scaleUpFont(13),
                                            fontWeight: '400',
                                            color: colors.colorTextSubtle,
                                        }}
                                        fontFamily="regular"
                                        useFontForAllLanguages
                                    >
                                        {' '}
                                        / {quote}
                                    </AppText>
                                </View>
                                <HighlightText
                                    text={item.symbol}
                                    keyword={keyword}
                                    style={{
                                        fontSize: scaleUpFont(12),
                                        fontWeight: '500',
                                        color: colors.colorTextSubtle,
                                    }}
                                    highlightColor={colors.colorTextGreenDeep}
                                />
                            </View>
                        ) : (
                            <>
                                <HighlightText
                                    text={item.symbol}
                                    keyword={keyword}
                                    style={{
                                        fontSize: 14,
                                        fontWeight: '600',
                                        color: colors.colorText,
                                        display: 'flex',
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                    }}
                                    highlightColor={colors.colorTextGreenDeep}
                                />
                                <AppText
                                    style={{
                                        fontSize: scaleUpFont(13),
                                        fontWeight: '400',
                                        color: colors.colorTextSubtle,
                                    }}
                                    fontFamily="regular"
                                    useFontForAllLanguages
                                >
                                    {' '}
                                    / {quote}
                                </AppText>
                            </>
                        )}
                    </>
                )}
            </View>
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
                    {item.is_collect === 1 ? (
                        <FavoriteCheck size={18} />
                    ) : (
                        <FavoriteUnCheck size={18} fillColor={colors.colorTextWarning} />
                    )}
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
