import React, { memo, useCallback } from 'react'
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import SortToggle from '@/components/SortToggle'
import ContractPickerListRow from './ContractPickerListRow'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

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
    headerPrice: {
        width: proportionalScale(108),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    headerChange: {
        width: proportionalScale(90),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    listContent: {
        paddingBottom: proportionalVerticalScale(20),
    },
    emptyWrap: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: proportionalVerticalScale(56),
    },
})

const ContractPickerList = memo(function ContractPickerList({
    list,
    loading,
    error,
    language,
    activeCategory,
    sortState,
    onToggleSort,
    onPressItem,
    onToggleFavorite,
    onRetry,
    forceDark = false,
}) {
    const { t } = useTranslation()

    const priceSortValue =
        sortState?.field === 'lastPrice' ? (sortState?.order ?? 'none') : 'none'
    const changeSortValue =
        sortState?.field === 'changePct' ? (sortState?.order ?? 'none') : 'none'

    const keyExtractor = useCallback(
        (item, index) =>
            `${item?.fav_id ?? 'no-fav'}:${item?.symbol ?? 'unknown'}:${item?.product ?? item?.type ?? 'unknown'}:${index}`,
        [],
    )

    const renderItem = useCallback(
        ({ item }) => (
            <ContractPickerListRow
                item={item}
                language={language}
                activeCategory={activeCategory}
                onPressItem={onPressItem}
                onToggleFavorite={onToggleFavorite}
                forceDark={forceDark}
            />
        ),
        [activeCategory, forceDark, language, onPressItem, onToggleFavorite],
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

            <View style={styles.headerPrice}>
                <SortToggle
                    label={t('stonks_latest_price')}
                    value={priceSortValue}
                    onChange={() => onToggleSort('lastPrice')}
                    textStyle={styles.headerText}
                />
            </View>

            <View style={styles.headerChange}>
                <SortToggle
                    label={t('market_today_change')}
                    value={changeSortValue}
                    onChange={() => onToggleSort('changePct')}
                    textStyle={styles.headerText}
                />
            </View>
        </View>
    )

    if (loading && list.length === 0) {
        return (
            <View className="flex-1">
                {header}
                <View style={styles.emptyWrap}>
                    <ActivityIndicator size="small" color="#999" />
                </View>
            </View>
        )
    }

    if (error && list.length === 0) {
        return (
            <View className="flex-1">
                {header}
                <View style={styles.emptyWrap}>
                    <AppText className="text-[--color-text] text-center" fontFamily="medium">
                        {t('market_list_error_title')}
                    </AppText>
                    <Pressable onPress={onRetry} className="mt-3">
                        <AppText className="text-[--color-text-up]" fontFamily="medium">
                            {t('common_button_retry')}
                        </AppText>
                    </Pressable>
                </View>
            </View>
        )
    }

    if (list.length === 0) {
        return (
            <View className="flex-1">
                {header}
                <View style={styles.emptyWrap}>
                    <NoDataIcon size={96} fill={''} />
                    <AppText className="text-[--color-text] text-center mt-4" fontFamily="medium">
                        {t('market_empty_title')}
                    </AppText>
                </View>
            </View>
        )
    }

    return (
        <View className="flex-1">
            {header}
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
            />
        </View>
    )
})

export default ContractPickerList
