import React, { useState, useCallback, useMemo } from 'react'
import { View, Pressable, FlatList, StyleSheet } from 'react-native'
import { useSelector } from 'react-redux'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import SkeletonLoading from 'expo-skeleton-loading'
import dayjs from 'dayjs'
import AppText from '@/components/AppText'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import DateRangePickerSheet from '@/components/DateRangePickerSheet'
import CalendarIcon from '@/assets/icon/accont/CalendarIcon'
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

// 模拟数据（上线前替换为真实接口）
const MOCK_DATA = [
    { id: '1', uid: '389406', date: '2026/01/24', amount: '+53.25 USDT', type: 'direct' },
    { id: '2', uid: '512893', date: '2026/01/24', amount: '+12.80 USDT', type: 'direct' },
    { id: '3', uid: '207641', date: '2026/01/23', amount: '+88.50 USDT', type: 'indirect' },
    { id: '4', uid: '445012', date: '2026/01/23', amount: '+5.10 USDT', type: 'direct' },
    { id: '5', uid: '389406', date: '2026/01/22', amount: '+120.00 USDT', type: 'direct' },
    { id: '6', uid: '601847', date: '2026/01/22', amount: '+33.75 USDT', type: 'indirect' },
    { id: '7', uid: '773291', date: '2026/01/21', amount: '+7.60 USDT', type: 'direct' },
    { id: '8', uid: '158034', date: '2026/01/21', amount: '+201.40 USDT', type: 'direct' },
    { id: '9', uid: '389406', date: '2026/01/20', amount: '+45.00 USDT', type: 'direct' },
    { id: '10', uid: '924567', date: '2026/01/20', amount: '+16.30 USDT', type: 'direct' },
    { id: '11', uid: '681023', date: '2026/01/19', amount: '+72.15 USDT', type: 'indirect' },
    { id: '12', uid: '445012', date: '2026/01/19', amount: '+9.90 USDT', type: 'direct' },
    { id: '13', uid: '310855', date: '2026/01/18', amount: '+55.00 USDT', type: 'direct' },
    { id: '14', uid: '389406', date: '2026/01/18', amount: '+28.45 USDT', type: 'direct' },
    { id: '15', uid: '512893', date: '2026/01/17', amount: '+140.20 USDT', type: 'direct' },
    { id: '16', uid: '207641', date: '2026/01/17', amount: '+3.50 USDT', type: 'indirect' },
]

const MOCK_TOTAL_EARNINGS = '293,485.34'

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

// 总收益卡片骨架屏
function TotalEarningsSkeleton() {
    const theme = useSelector((state) => state.user.theme)
    const background = theme === 'light' ? '#d9d9d9' : '#555555'
    const highlight = theme === 'light' ? '#ffffff' : '#666666'

    return (
        <SkeletonLoading background={background} highlight={highlight}>
            <View style={skeletonStyles.summaryCard}>
                <View style={skeletonStyles.summaryValueBlock} />
                <View style={skeletonStyles.summaryLabelBlock} />
            </View>
        </SkeletonLoading>
    )
}

const CommissionFeeTab = ({ isAgentUser = false }) => {
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const palette = jsTheme[theme]
    const insets = useSafeAreaInsets()

    const [loading, setLoading] = useState(true)
    const [dateRange, setDateRange] = useState(() => ({
        start: dayjs().subtract(30, 'day').toDate(),
        end: dayjs().toDate(),
    }))
    const [isDatePickerOpen, setIsDatePickerOpen] = useState(false)

    // TODO: 上线前改为真实接口请求，移除 loading 模拟
    React.useEffect(() => {
        const timer = setTimeout(() => setLoading(false), 1200)
        return () => clearTimeout(timer)
    }, [])

    const dateText = useMemo(
        () =>
            `${dayjs(dateRange.start).format(DATE_FORMAT)} - ${dayjs(dateRange.end).format(DATE_FORMAT)}`,
        [dateRange],
    )

    const handleDateConfirm = useCallback(({ start, end }) => {
        setDateRange({ start, end })
    }, [])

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
                            <AppText
                                className="text-[--color-text-subtle-weak]"
                                style={[styles.typeText, styles.rightAlignText]}
                                fontFamily="regular"
                                useFontForAllLanguages
                            >
                                {t(COMMISSION_TYPE_LABEL_KEYS[item.type])}
                            </AppText>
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

    const keyExtractor = useCallback((item) => item.id, [])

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
                    {loading ? (
                        <TotalEarningsSkeleton />
                    ) : (
                        <View
                            className="bg-[--color-bg-rh] items-center justify-center"
                            style={styles.summaryCard}
                        >
                            <AppText
                                className="font-bold text-[--color-text]"
                                style={styles.summaryValue}
                                fontFamily="bold"
                            >
                                {MOCK_TOTAL_EARNINGS}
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
                    )}
                </View>
            )}

            {/* 记录列表 */}
            <View style={{ marginTop: pv(12) }}>
                {loading ? (
                    <RecordListSkeleton isAgentUser={isAgentUser} />
                ) : (
                    <FlatList
                        data={MOCK_DATA}
                        renderItem={renderItem}
                        keyExtractor={keyExtractor}
                        ListEmptyComponent={renderEmpty}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={[
                            styles.listContent,
                            { paddingBottom: Math.max(insets.bottom, pv(24)) },
                        ]}
                        bounces={false}
                    />
                )}
            </View>

            {/* 日期选择器 */}
            <DateRangePickerSheet
                isOpen={isDatePickerOpen}
                onClose={() => setIsDatePickerOpen(false)}
                onConfirm={handleDateConfirm}
                startDate={dateRange.start}
                endDate={dateRange.end}
            />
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
    // 列表
    listContent: {
        paddingHorizontal: ps(20),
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
    summaryCard: {
        borderRadius: ps(12),
        paddingVertical: pv(14),
        alignItems: 'center',
        gap: pv(6),
    },
    summaryValueBlock: {
        width: ps(120),
        height: pv(23),
        borderRadius: ps(4),
        backgroundColor: 'rgba(128,128,128,0.15)',
    },
    summaryLabelBlock: {
        width: ps(72),
        height: pv(12),
        borderRadius: ps(4),
        backgroundColor: 'rgba(128,128,128,0.10)',
    },
})

export default CommissionFeeTab
