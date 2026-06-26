import React, { useState, useCallback, useMemo } from 'react'
import {
    View,
    Pressable,
    FlatList,
    StyleSheet,
    ActivityIndicator,
    RefreshControl,
} from 'react-native'
import { useSelector } from 'react-redux'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import SkeletonLoading from 'expo-skeleton-loading'
import dayjs from 'dayjs'
import AppText from '@/components/AppText'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import DateRangePickerSheet, { getDefaultDateRange } from '@/components/DateRangePickerSheet'
import CalendarIcon from '@/assets/icon/CalendarIcon'
import useCommissionRebateRecords, { getRecordItemKey } from '../hooks/useCommissionRebateRecords'
import { jsTheme } from '@/theme/jstheme'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const ps = (n) => proportionalScale(n)
const pv = (n) => proportionalVerticalScale(n)
const pf = (n) => proportionalFontScale(n)

const DATE_FORMAT = 'YYYY-MM-DD'

const SKELETON_ROWS = 8

const COMMISSION_TYPE_LABEL_KEYS = {
    direct: 'invite_commission_type_direct',
    indirect: 'invite_commission_type_indirect',
}

// 骨架屏单行
function RecordRowSkeleton({ isAgentUser }) {
    const theme = useSelector((state) => state.user.theme)
    const background = theme === 'light' ? '#d9d9d9' : '#555555'
    const highlight = theme === 'light' ? '#ffffff' : '#666666'

    return (
        <SkeletonLoading background={background} highlight={highlight}>
            <View style={skeletonStyles.row}>
                <View style={skeletonStyles.left}>
                    <View style={skeletonStyles.uidBlock} />
                    <View style={skeletonStyles.dateBlock} />
                </View>
                {isAgentUser ? (
                    <View style={skeletonStyles.right}>
                        <View style={skeletonStyles.amountBlock} />
                        <View style={skeletonStyles.typeBlock} />
                    </View>
                ) : (
                    <View style={skeletonStyles.amountBlock} />
                )}
            </View>
        </SkeletonLoading>
    )
}

// 骨架屏列表
function RecordListSkeleton({ isAgentUser }) {
    return (
        <View style={skeletonStyles.list}>
            {Array.from({ length: SKELETON_ROWS }).map((_, i) => (
                <RecordRowSkeleton key={i} isAgentUser={isAgentUser} />
            ))}
        </View>
    )
}

const CommissionFeeTab = ({ isAgentUser = false }) => {
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const palette = jsTheme[theme]
    const insets = useSafeAreaInsets()

    const [dateRange, setDateRange] = useState(() => getDefaultDateRange(7))
    const [isDatePickerOpen, setIsDatePickerOpen] = useState(false)

    const {
        records,
        periodTotalRebate,
        initialLoading,
        refreshing,
        loadingMore,
        hasMore,
        loadMore,
        onRefresh,
    } = useCommissionRebateRecords({
        isAgentUser,
        startDate: dateRange.start,
        endDate: dateRange.end,
    })

    const loading = initialLoading

    const dateText = useMemo(
        () =>
            `${dayjs(dateRange.start).format(DATE_FORMAT)} - ${dayjs(dateRange.end).format(DATE_FORMAT)}`,
        [dateRange],
    )

    const handleDateConfirm = useCallback(({ start, end }) => {
        setDateRange({ start, end })
    }, [])

    const handleLoadMore = useCallback(() => {
        if (!hasMore || loadingMore || refreshing || initialLoading || records.length === 0) return
        loadMore()
    }, [hasMore, loadingMore, refreshing, initialLoading, records.length, loadMore])

    // 列表项渲染
    const renderItem = useCallback(
        ({ item, index }) => {
            const isFirst = index === 0
            return (
                <View style={[styles.listItem, isFirst && styles.listItemFirst]}>
                    <View style={styles.listItemLeft}>
                        <AppText
                            className="text-[--color-text]"
                            style={styles.uidText}
                            fontFamily="regular"
                        >
                            UID: {item.uid}
                        </AppText>
                        <AppText
                            className="text-[--color-text-subtle-weak]"
                            style={styles.dateText}
                            fontFamily="regular"
                        >
                            {item.date}
                        </AppText>
                    </View>
                    {isAgentUser ? (
                        <View style={styles.listItemRight}>
                            <AppText
                                className="text-[--color-text]"
                                style={[styles.amountText, styles.rightAlignText]}
                                fontFamily="bold"
                            >
                                {item.amount}
                            </AppText>
                            {item.type ? (
                                <AppText
                                    className="text-[--color-text-subtle-weak]"
                                    style={[styles.typeText, styles.rightAlignText]}
                                    fontFamily="regular"
                                    useFontForAllLanguages
                                >
                                    {t(COMMISSION_TYPE_LABEL_KEYS[item.type])}
                                </AppText>
                            ) : null}
                        </View>
                    ) : (
                        <View style={styles.listItemRight}>
                            <AppText
                                className="text-[--color-text]"
                                style={[styles.amountText, styles.rightAlignText]}
                                fontFamily="bold"
                            >
                                {item.amount}
                            </AppText>
                        </View>
                    )}
                </View>
            )
        },
        [isAgentUser, t],
    )

    const keyExtractor = useCallback((item) => getRecordItemKey(item), [])

    const renderEmpty = useCallback(
        () => <EmptyDataComponent showEmpty customText={t('invite_empty_commission_records')} />,
        [t],
    )

    return (
        <View style={styles.content}>
            {/* 筛选区：日期选择 */}
            <View style={styles.filterSection}>
                <View style={styles.filterRow}>
                    <Pressable
                        style={[styles.dateChip, { borderColor: palette.colorBorderHeader3 }]}
                        onPress={() => setIsDatePickerOpen(true)}
                    >
                        <AppText
                            className="text-[--color-text]"
                            style={styles.dateChipText}
                            fontFamily="regular"
                        >
                            {dateText}
                        </AppText>
                        <CalendarIcon size={16} />
                    </Pressable>
                </View>
                {!isAgentUser && (
                    <View style={styles.filterRow}>
                        <AppText
                            className="text-[--color-text-subtle]"
                            style={styles.hintText}
                            fontFamily="regular"
                            useFontForAllLanguages
                        >
                            {t('invite_rebate_update_hint')}
                        </AppText>
                    </View>
                )}
            </View>

            {/* 代理用户：总收益卡片 */}
            {isAgentUser && (
                <View style={styles.summarySection}>
                    <View
                        className="bg-[--color-bg-rh] items-center justify-center"
                        style={styles.summaryCard}
                    >
                        <AppText
                            className="font-bold text-[--color-text]"
                            style={styles.summaryValue}
                            fontFamily="bold"
                        >
                            {initialLoading ? '--' : periodTotalRebate}
                        </AppText>
                        <AppText
                            className="text-[--color-text-subtle]"
                            style={styles.summaryLabel}
                            fontFamily="regular"
                            useFontForAllLanguages
                        >
                            {t('invite_total_earnings_usdt')}
                        </AppText>
                    </View>
                </View>
            )}

            {/* 记录列表 */}
            <View style={styles.listSection}>
                {loading ? (
                    <RecordListSkeleton isAgentUser={isAgentUser} />
                ) : (
                    <FlatList
                        style={styles.list}
                        data={records}
                        renderItem={renderItem}
                        keyExtractor={keyExtractor}
                        ListEmptyComponent={renderEmpty}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={[
                            styles.listContent,
                            { paddingBottom: Math.max(insets.bottom, pv(24)) },
                            records.length === 0 && styles.emptyListContent,
                        ]}
                        bounces={false}
                        refreshControl={
                            <RefreshControl
                                tintColor="#d9d9d9"
                                refreshing={refreshing}
                                onRefresh={onRefresh}
                            />
                        }
                        onEndReached={handleLoadMore}
                        onEndReachedThreshold={0.2}
                        ListFooterComponent={
                            loadingMore ? (
                                <View className="items-center justify-center py-4">
                                    <ActivityIndicator size="small" color="#999" />
                                </View>
                            ) : null
                        }
                    />
                )}
            </View>

            {/* 日期选择器 */}
            {isDatePickerOpen&&
             <DateRangePickerSheet
                isOpen={isDatePickerOpen}
                onClose={() => setIsDatePickerOpen(false)}
                onConfirm={handleDateConfirm}
                startDate={dateRange.start}
                endDate={dateRange.end}
            />}
           
        </View>
    )
}

const styles = StyleSheet.create({
    content: {
        flex: 1,
        marginTop: pv(20),
    },
    // 筛选区（日期 + 提示文字分两行）
    filterSection: {
        gap: pv(12),
        paddingTop: pv(12),
    },
    filterRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: ps(20),
    },
    dateChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: ps(6),
        paddingHorizontal: ps(12),
        paddingVertical: pv(10),
        borderWidth: 1,
        borderRadius: ps(8),
    },
    dateChipText: {
        fontSize: pf(12),
    },
    hintText: {
        fontSize: pf(12),
    },
    // 总收益卡片
    summarySection: {
        paddingHorizontal: ps(20),
        marginTop: pv(12),
    },
    summaryCard: {
        borderRadius: ps(12),
        paddingVertical: pv(14),
        gap: pv(6),
    },
    summaryValue: {
        fontSize: pf(18),
        lineHeight: pv(23),
    },
    summaryLabel: {
        fontSize: pf(12),
    },
    listSection: {
        flex: 1,
        marginTop: pv(12),
    },
    list: {
        flex: 1,
    },
    // 列表
    listContent: {
        paddingHorizontal: ps(20),
    },
    emptyListContent: {
        flexGrow: 1,
        justifyContent: 'center',
    },
    listItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: pv(14),
    },
    listItemFirst: {
        paddingTop: 0,
    },
    listItemLeft: {
        gap: pv(4),
    },
    listItemRight: {
        flex: 1,
        alignItems: 'flex-end',
        gap: pv(4),
    },
    rightAlignText: {
        textAlign: 'right',
    },
    uidText: {
        fontSize: pf(14),
        lineHeight: pv(17),
    },
    dateText: {
        fontSize: pf(14),
        lineHeight: pv(17),
    },
    amountText: {
        fontSize: pf(14),
        lineHeight: pv(17),
    },
    typeText: {
        fontSize: pf(12),
        lineHeight: pv(14),
    },
})

const skeletonStyles = StyleSheet.create({
    list: {
        paddingHorizontal: ps(20),
        gap: pv(6),
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: pv(14),
    },
    left: {
        gap: pv(6),
    },
    right: {
        flex: 1,
        alignItems: 'flex-end',
        gap: pv(4),
    },
    uidBlock: {
        width: ps(90),
        height: pv(16),
        borderRadius: ps(4),
        backgroundColor: 'rgba(128,128,128,0.15)',
    },
    dateBlock: {
        width: ps(72),
        height: pv(14),
        borderRadius: ps(4),
        backgroundColor: 'rgba(128,128,128,0.10)',
    },
    amountBlock: {
        width: ps(100),
        height: pv(16),
        borderRadius: ps(4),
        backgroundColor: 'rgba(128,128,128,0.15)',
    },
    typeBlock: {
        width: ps(110),
        height: pv(12),
        borderRadius: ps(4),
        backgroundColor: 'rgba(128,128,128,0.10)',
    },
})

export default CommissionFeeTab
