import React, { memo, useCallback } from 'react'
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import AlignAndroidText from '@/components/AlignAndroidText'
import ContractPickerListRow from './ContractPickerListRow'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: proportionalVerticalScale(14),
        paddingBottom: proportionalVerticalScale(8),
    },
    nameCol: {
        flex: 1,
    },
    metricCol: {
        width: proportionalScale(132),
        alignItems: 'flex-end',
        justifyContent: 'center',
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

function SortHeaderLabel({ label, active, order, onPress }) {
    return (
        <Pressable onPress={onPress} className="flex-row items-center justify-end">
            <AlignAndroidText
                className={active ? 'text-[--color-text]' : 'text-[--color-text-subtle]'}
                style={{
                    fontSize: proportionalFontScale(12),
                    lineHeight: proportionalFontScale(16),
                }}
            >
                {label}
            </AlignAndroidText>
            <AlignAndroidText
                className={active ? 'text-[--color-text]' : 'text-[--color-text-subtle-weak]'}
                style={{
                    marginLeft: proportionalScale(4),
                    fontSize: proportionalFontScale(10),
                    lineHeight: proportionalFontScale(12),
                }}
            >
                {active ? (order === 'asc' ? '^' : 'v') : '<>'}
            </AlignAndroidText>
        </Pressable>
    )
}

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
        <View style={styles.header}>
            <AlignAndroidText
                className="text-[--color-text-subtle]"
                style={[
                    styles.nameCol,
                    {
                        fontSize: proportionalFontScale(12),
                        lineHeight: proportionalFontScale(16),
                    },
                ]}
            >
                {t('swaptrade_market_item_name')}
            </AlignAndroidText>
            <View style={styles.metricCol}>
                <SortHeaderLabel
                    label={t('swaptrade_market_price_24hchange')}
                    active={sortState?.field === 'changePct'}
                    order={sortState?.order}
                    onPress={() => onToggleSort('changePct')}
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
