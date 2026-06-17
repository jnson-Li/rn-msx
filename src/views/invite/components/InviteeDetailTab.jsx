import React, { useState, useCallback, useEffect, useRef } from 'react'
import { View, Pressable, FlatList, StyleSheet } from 'react-native'
import { useSelector } from 'react-redux'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import SkeletonLoading from 'expo-skeleton-loading'
import AppText from '@/components/AppText'
import BottomCard from '@/components/BottomCard'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import ChevronDownIcon from '@/assets/icon/ChevronDownIcon'
import ChooseIcon from '@/assets/icon/trade/ChooseIcon'
import { jsTheme } from '@/theme/jstheme'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const ps = (n) => proportionalScale(n)
const pv = (n) => proportionalVerticalScale(n)
const pf = (n) => proportionalFontScale(n)

const SKELETON_ROWS = 8

const COMMISSION_TYPE_LABELS = {
    direct: '手续费返佣(直推)',
    indirect: '手续费返佣(间推)',
}

// 排序选项
const SORT_OPTIONS = [
    { key: 'earnings_desc', label: '收益从高到低' },
    { key: 'earnings_asc', label: '收益从低到高' },
    { key: 'time_desc', label: '时间从近到远' },
    { key: 'time_asc', label: '时间从远到近' },
]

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

const MOCK_AGENT_STATS = {
    directCount: '454',
    indirectCount: '23',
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

// 直推/间推人数卡片骨架屏
function ReferralStatsSkeleton() {
    const theme = useSelector((state) => state.user.theme)
    const background = theme === 'light' ? '#d9d9d9' : '#555555'
    const highlight = theme === 'light' ? '#ffffff' : '#666666'

    return (
        <SkeletonLoading background={background} highlight={highlight}>
            <View style={skeletonStyles.statsCard}>
                <View style={skeletonStyles.statsColumn}>
                    <View style={skeletonStyles.statsValueBlock} />
                    <View style={skeletonStyles.statsLabelBlock} />
                </View>
                <View style={skeletonStyles.statsColumn}>
                    <View style={skeletonStyles.statsValueBlock} />
                    <View style={skeletonStyles.statsLabelBlock} />
                </View>
            </View>
        </SkeletonLoading>
    )
}

const InviteeDetailTab = ({ isAgentUser = false }) => {
    const theme = useSelector((state) => state.user.theme)
    const palette = jsTheme[theme]
    const insets = useSafeAreaInsets()

    const sortSheetRef = useRef(null)
    const isSortSheetVisibleRef = useRef(false)

    const [loading, setLoading] = useState(true)
    const [sortKey, setSortKey] = useState('earnings_desc')
    const [isSortSheetOpen, setIsSortSheetOpen] = useState(false)

    // TODO: 上线前改为真实接口请求，移除 loading 模拟
    React.useEffect(() => {
        const timer = setTimeout(() => setLoading(false), 1200)
        return () => clearTimeout(timer)
    }, [])

    const currentSortLabel = SORT_OPTIONS.find((o) => o.key === sortKey)?.label || ''

    const handleOpenSortSheet = useCallback(() => {
        setIsSortSheetOpen(true)
    }, [])

    useEffect(() => {
        if (isSortSheetOpen) {
            const frame = requestAnimationFrame(() => {
                sortSheetRef.current?.open()
            })
            return () => cancelAnimationFrame(frame)
        }
        if (isSortSheetVisibleRef.current) {
            sortSheetRef.current?.close()
        }
    }, [isSortSheetOpen])

    const handleSortSheetChanges = useCallback((visible) => {
        isSortSheetVisibleRef.current = visible
        if (!visible) setIsSortSheetOpen(false)
    }, [])

    const handleSortSheetDismiss = useCallback(() => {
        isSortSheetVisibleRef.current = false
        setIsSortSheetOpen(false)
    }, [])

    const handleSortSelect = useCallback((key) => {
        setSortKey(key)
        sortSheetRef.current?.close()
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
                            className={
                                isAgentUser
                                    ? 'text-[--color-text-subtle-weak]'
                                    : 'text-[--color-text-subtle]'
                            }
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
                                style={styles.amountText}
                                fontFamily="bold"
                            >
                                {item.amount}
                            </AppText>
                            <AppText
                                className="text-[--color-text-subtle-weak]"
                                style={styles.typeText}
                                fontFamily="regular"
                                useFontForAllLanguages
                            >
                                {COMMISSION_TYPE_LABELS[item.type]}
                            </AppText>
                        </View>
                    ) : (
                        <AppText
                            className="text-[--color-text]"
                            style={styles.amountText}
                            fontFamily="bold"
                        >
                            {item.amount}
                        </AppText>
                    )}
                </View>
            )
        },
        [isAgentUser],
    )

    const keyExtractor = useCallback((item) => item.id, [])

    const renderEmpty = useCallback(
        () => <EmptyDataComponent showEmpty customText="暂无邀请用户明细" />,
        [],
    )

    return (
        <View style={styles.content}>
            {/* 筛选区：排序按钮 */}
            <View style={styles.filterSection}>
                <View style={styles.filterRow}>
                    <Pressable
                        style={[styles.sortChip, { borderColor: palette.colorBorderHeader3 }]}
                        onPress={handleOpenSortSheet}
                    >
                        <AppText
                            className="text-[--color-text]"
                            style={styles.sortChipText}
                            fontFamily="regular"
                            useFontForAllLanguages
                        >
                            {currentSortLabel}
                        </AppText>
                        <ChevronDownIcon width={ps(10)} height={pv(6)} fill={palette.colorText} />
                    </Pressable>
                </View>
            </View>

            {/* 代理用户：直推/间推人数卡片 */}
            {isAgentUser && (
                <View style={styles.summarySection}>
                    {loading ? (
                        <ReferralStatsSkeleton />
                    ) : (
                        <View
                            className="bg-[--color-bg-rh] flex-row items-center"
                            style={styles.statsCard}
                        >
                            <View style={styles.statsColumn}>
                                <AppText
                                    className="font-bold text-[--color-text]"
                                    style={styles.statsValue}
                                    fontFamily="bold"
                                >
                                    {MOCK_AGENT_STATS.directCount}
                                </AppText>
                                <AppText
                                    className="text-[--color-text-subtle]"
                                    style={styles.statsLabel}
                                    fontFamily="regular"
                                    useFontForAllLanguages
                                >
                                    直推人数
                                </AppText>
                            </View>
                            <View style={styles.statsColumn}>
                                <AppText
                                    className="font-bold text-[--color-text]"
                                    style={styles.statsValue}
                                    fontFamily="bold"
                                >
                                    {MOCK_AGENT_STATS.indirectCount}
                                </AppText>
                                <AppText
                                    className="text-[--color-text-subtle]"
                                    style={styles.statsLabel}
                                    fontFamily="regular"
                                    useFontForAllLanguages
                                >
                                    间推人数
                                </AppText>
                            </View>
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

            {/* 排序底部弹框 */}
            <BottomCard
                ref={sortSheetRef}
                name="inviteeSortSheet"
                scrollEnabled={false}
                enableDynamicSizing
                handleChanges={handleSortSheetChanges}
                handleDismiss={handleSortSheetDismiss}
            >
                <View style={styles.sheetContent}>
                    {SORT_OPTIONS.map((option) => {
                        const isSelected = option.key === sortKey
                        return (
                            <Pressable
                                key={option.key}
                                style={styles.sheetOptionRow}
                                onPress={() => handleSortSelect(option.key)}
                            >
                                <AppText
                                    className="text-[--color-text]"
                                    style={styles.sheetOptionText}
                                    fontFamily="regular"
                                    useFontForAllLanguages
                                >
                                    {option.label}
                                </AppText>
                                {isSelected ? <ChooseIcon size={ps(16)} /> : null}
                            </Pressable>
                        )
                    })}
                </View>
            </BottomCard>
        </View>
    )
}

const styles = StyleSheet.create({
    content: {
        flex: 1,
        marginTop: pv(20),
    },
    // 筛选区
    filterSection: {
        gap: pv(12),
        paddingTop: pv(12),
    },
    filterRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: ps(20),
    },
    sortChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: ps(4),
        paddingHorizontal: ps(12),
        paddingVertical: pv(10),
        borderWidth: 1,
        borderRadius: ps(8),
    },
    sortChipText: {
        fontSize: pf(12),
    },
    // 直推/间推人数卡片
    summarySection: {
        paddingHorizontal: ps(20),
        marginTop: pv(12),
    },
    statsCard: {
        borderRadius: ps(12),
        paddingVertical: pv(14),
    },
    statsColumn: {
        flex: 1,
        alignItems: 'center',
        gap: pv(6),
    },
    statsValue: {
        fontSize: pf(18),
        lineHeight: pv(23),
    },
    statsLabel: {
        fontSize: pf(12),
    },
    // 底部弹框内容
    sheetContent: {
        gap: pv(22),
    },
    sheetOptionRow: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: pv(10),
    },
    sheetOptionText: {
        fontSize: pf(14),
        lineHeight: pv(20),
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
        alignItems: 'center',
        gap: pv(4),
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
        alignItems: 'center',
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
    statsCard: {
        flexDirection: 'row',
        borderRadius: ps(12),
        paddingVertical: pv(14),
    },
    statsColumn: {
        flex: 1,
        alignItems: 'center',
        gap: pv(6),
    },
    statsValueBlock: {
        width: ps(48),
        height: pv(23),
        borderRadius: ps(4),
        backgroundColor: 'rgba(128,128,128,0.15)',
    },
    statsLabelBlock: {
        width: ps(56),
        height: pv(12),
        borderRadius: ps(4),
        backgroundColor: 'rgba(128,128,128,0.10)',
    },
})

export default InviteeDetailTab
