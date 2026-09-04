import React, { memo, useCallback, useMemo } from 'react'
import { ActivityIndicator, FlatList, Platform, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import AppText from '@/components/AppText'
import NetworkError from '@/assets/icon/NetworkError'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import SortToggle from '@/components/SortToggle'
import { ListOpeningCountdownProvider } from '@/features/opening-countdown'
import ContractPickerListRow from './ContractPickerListRow'
import { getContractPickerCategories } from '../contractPickerV2.config'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import { formatMarketCryptoSpotBaseSymbol } from '@/utils/marketCryptoSpotSymbol'

const getFavoritePendingKey = (item, activeCategory) => {
    const rawType = Number(item?.product ?? item?.favoriteType ?? item?.type)
    const favoriteType =
        Number.isFinite(rawType) && rawType > 0
            ? rawType
            : activeCategory === 'crypto'
              ? 5
              : activeCategory === 'rwa'
                ? 1
                : 0
    const rawSymbol = String(item?.symbol ?? '')
    const favoriteSymbol =
        favoriteType === 5
            ? formatMarketCryptoSpotBaseSymbol(rawSymbol).replace(/\.M$/i, '')
            : rawSymbol.replace(/\.M$/i, '')

    return `${favoriteSymbol}:${favoriteType}`
}

const styles = StyleSheet.create({
    headerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: proportionalVerticalScale(14),
        paddingBottom: proportionalVerticalScale(8),
    },
    headerText: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalFontScale(16),
    },
    headerName: {
        flex: 1,
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    headerSeparator: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalFontScale(16),
        marginHorizontal: proportionalScale(4),
    },
    listContainer: Platform.select({
        android: { height: '88%' },
        default: { flex: 1 },
    }),
    listContent: {
        paddingBottom: proportionalVerticalScale(20),
    },
    loadingWrap: {
        alignItems: 'center',
        paddingTop: proportionalVerticalScale(36),
    },
    emptyWrap: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    errorContent: {
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        gap: proportionalVerticalScale(10),
    },
    errorTitle: {
        fontSize: proportionalFontScale(17),
    },
    errorDesc: {
        fontSize: proportionalFontScale(13),
    },
})

const ContractPickerList = memo(function ContractPickerList({
    list,
    loading,
    error,
    keyword,
    searchHighlightColor,
    language,
    activeCategory,
    primaryTab,
    sortState,
    onToggleSort,
    onPressItem,
    onToggleFavorite,
    favoritePendingMap = {},
    quoteMap,
    onRetry,
    forceDark = false,
    enabled = true,
}) {
    const { t } = useTranslation()

    const emptyText = useMemo(() => {
        if (primaryTab !== 'favorites') {
            return t('stonks_detail_no_data')
        }

        const categoryOptions = getContractPickerCategories('favorites')
        const defaultCategoryKey = categoryOptions[0]?.key ?? 'all'
        const activeCategoryLabel =
            categoryOptions.find((item) => item.key === activeCategory)?.label ?? activeCategory

        if (activeCategory === defaultCategoryKey) {
            return t('market_empty_no_favorites')
        }
        // 动态展示 例如  RWA合约暂无自选
        // return t('market_empty_no_favorites_in_category', { category: activeCategoryLabel })
        return t('market_empty_no_favorites_in_category', { category: '' })
    }, [activeCategory, primaryTab, t])

    const priceSortValue = sortState?.field === 'lastPrice' ? (sortState?.order ?? 'none') : 'none'
    const changeSortValue = sortState?.field === 'changePct' ? (sortState?.order ?? 'none') : 'none'
    const sortToggleThemeColors = forceDark ? jsTheme.dark : undefined

    const keyExtractor = useCallback((item) => {
        const symbol = String(item?.symbol ?? 'unknown')
        const product = String(item?.product ?? item?.favoriteType ?? item?.type ?? 'unknown')

        return `${symbol}:${product}`
    }, [])

    const renderItem = useCallback(
        ({ item }) => {
            const itemKey = keyExtractor(item)
            return (
                <ContractPickerListRow
                    item={item}
                    quote={quoteMap?.[itemKey]}
                    keyword={keyword}
                    searchHighlightColor={searchHighlightColor}
                    language={language}
                    activeCategory={activeCategory}
                    onPressItem={onPressItem}
                    onToggleFavorite={onToggleFavorite}
                    isFavoritePending={
                        !!favoritePendingMap[getFavoritePendingKey(item, activeCategory)]
                    }
                    forceDark={forceDark}
                />
            )
        },
        [
            activeCategory,
            forceDark,
            keyword,
            language,
            onPressItem,
            onToggleFavorite,
            favoritePendingMap,
            quoteMap,
            searchHighlightColor,
            keyExtractor,
        ],
    )

    const header = (
        <View style={styles.headerContainer}>
            <AppText
                style={[styles.headerText, styles.headerName]}
                className="text-[--color-text-subtle]"
                fontFamily="regular"
            >
                {t('swaptrade_market_item_name')}
            </AppText>

            <View style={styles.headerRight}>
                <SortToggle
                    label={t('stonks_latest_price')}
                    value={priceSortValue}
                    onChange={() => onToggleSort('lastPrice')}
                    textStyle={styles.headerText}
                    themeColors={sortToggleThemeColors}
                />
                <AppText
                    style={styles.headerSeparator}
                    className="text-[--color-text-subtle]"
                    fontFamily="regular"
                >
                    /
                </AppText>
                <SortToggle
                    label={t('market_today_change')}
                    value={changeSortValue}
                    onChange={() => onToggleSort('changePct')}
                    textStyle={styles.headerText}
                    themeColors={sortToggleThemeColors}
                />
            </View>
        </View>
    )

    let content = null

    if (loading && list.length === 0) {
        content = (
            <View className="flex-1">
                {header}
                <View style={styles.loadingWrap}>
                    <ActivityIndicator size="small" color="#999" />
                </View>
            </View>
        )
    } else if (error && list.length === 0) {
        content = (
            <View className="flex-1">
                {header}
                <View style={styles.emptyWrap}>
                    <View style={styles.errorContent}>
                        <NetworkError size={proportionalScale(96)} />
                        <AppText
                            style={styles.errorTitle}
                            className="text-center text-[--color-text]"
                            fontFamily="regular"
                        >
                            {t('market_list_error_title')}
                        </AppText>
                        <AppText
                            style={styles.errorDesc}
                            className="text-center text-[--color-text-subtle]"
                            fontFamily="regular"
                        >
                            {t('market_list_error_network_retry')}
                        </AppText>
                    </View>
                </View>
            </View>
        )
    } else if (list.length === 0) {
        content = (
            <View className="flex-1">
                {header}
                <View style={styles.emptyWrap}>
                    <NoDataIcon size={96} fill={''} />
                    <AppText
                        className="text-[--color-text-subtle] text-center mt-4"
                        fontFamily="medium"
                    >
                        {emptyText}
                    </AppText>
                </View>
            </View>
        )
    } else {
        content = (
            <View className="flex-1">
                {header}
                <View style={styles.listContainer}>
                    <FlatList
                        data={list}
                        keyExtractor={keyExtractor}
                        renderItem={renderItem}
                        contentContainerStyle={styles.listContent}
                        showsVerticalScrollIndicator={false}
                        removeClippedSubviews={false}
                        initialNumToRender={12}
                        maxToRenderPerBatch={10}
                        windowSize={10}
                        updateCellsBatchingPeriod={50}
                        nestedScrollEnabled={Platform.OS === 'android'}
                        overScrollMode={Platform.OS === 'android' ? 'never' : 'auto'}
                        bounces={Platform.OS !== 'android'}
                    />
                </View>
            </View>
        )
    }

    return (
        <ListOpeningCountdownProvider
            mainTabKey={primaryTab}
            categoryKey={activeCategory}
            quoteMap={quoteMap}
            getItemKey={keyExtractor}
            items={list}
            enabled={enabled}
        >
            {content}
        </ListOpeningCountdownProvider>
    )
})

export default ContractPickerList
