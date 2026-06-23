import React, { useCallback, useMemo, useState } from 'react'
import {
    View,
    FlatList,
    StyleSheet,
    ActivityIndicator,
    RefreshControl,
    Pressable,
} from 'react-native'
import { useSelector } from 'react-redux'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import SkeletonLoading from 'expo-skeleton-loading'
import AppText from '@/components/AppText'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import DownArrow from '@/assets/icon/DownArrow'
import InviteSortFilterSheet, { getInviteSortOptions } from './InviteSortFilterSheet'
import useInvitationRecords, { getRecordItemKey } from '../hooks/useInvitationRecords'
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

const DEFAULT_SORT_KEY = 'time_desc'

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

const InviteeDetailTab = ({ isAgentUser = false }) => {
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const palette = jsTheme[theme]
    const insets = useSafeAreaInsets()
    const [sortKey, setSortKey] = useState(DEFAULT_SORT_KEY)
    const [isSortSheetOpen, setIsSortSheetOpen] = useState(false)
    const {
        records,
        directInviteCount,
        indirectInviteCount,
        initialLoading,
        refreshing,
        loadingMore,
        hasMore,
        loadMore,
        onRefresh,
    } = useInvitationRecords({ isAgentUser, sortKey })

    const selectedSortLabel = useMemo(() => {
        const options = getInviteSortOptions(t)
        return options.find((option) => option.key === sortKey)?.label ?? t('invite_sort_time_desc')
    }, [sortKey, t])

    const handleLoadMore = useCallback(() => {
        if (!hasMore || loadingMore || refreshing || initialLoading || records.length === 0) return
        loadMore()
    }, [hasMore, loadingMore, refreshing, initialLoading, records.length, loadMore])

    const handleRefresh = useCallback(() => {
        onRefresh()
    }, [onRefresh])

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
                                {t(item.remarkLabelKey)}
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

    const keyExtractor = useCallback((item) => getRecordItemKey(item), [])

    const renderEmpty = useCallback(
        () => (
            <View style={styles.emptyState}>
                <EmptyDataComponent showEmpty customText={t('invite_empty_invitee_details')} />
            </View>
        ),
        [t],
    )

    return (
        <View style={styles.content}>
            <View style={styles.filterSection}>
                <View style={styles.filterRow}>
                    <Pressable
                        style={[styles.sortChip, { borderColor: palette.colorBorderHeader3 }]}
                        onPress={() => setIsSortSheetOpen(true)}
                    >
                        <AppText
                            className="text-[--color-text]"
                            style={styles.sortChipText}
                            fontFamily="regular"
                            useFontForAllLanguages
                        >
                            {selectedSortLabel}
                        </AppText>
                        <View style={styles.arrowWrap}>
                            <DownArrow
                                width={12}
                                height={12}
                                style={{
                                    transform: [{ rotate: isSortSheetOpen ? '180deg' : '0deg' }],
                                }}
                            />
                        </View>
                    </Pressable>
                </View>
            </View>

            {isAgentUser && (
                <View style={styles.summarySection}>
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
                                {initialLoading ? '0' : directInviteCount}
                            </AppText>
                            <AppText
                                className="text-[--color-text-subtle]"
                                style={styles.statsLabel}
                                fontFamily="regular"
                                useFontForAllLanguages
                            >
                                {t('invite_direct_referral_count')}
                            </AppText>
                        </View>
                        <View style={styles.statsColumn}>
                            <AppText
                                className="font-bold text-[--color-text]"
                                style={styles.statsValue}
                                fontFamily="bold"
                            >
                                {initialLoading ? '0' : indirectInviteCount}
                            </AppText>
                            <AppText
                                className="text-[--color-text-subtle]"
                                style={styles.statsLabel}
                                fontFamily="regular"
                                useFontForAllLanguages
                            >
                                {t('invite_indirect_referral_count')}
                            </AppText>
                        </View>
                    </View>
                </View>
            )}

            {/* 记录列表 */}
            <View style={styles.listSection}>
                {initialLoading ? (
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
                                onRefresh={handleRefresh}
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

            <InviteSortFilterSheet
                isOpen={isSortSheetOpen}
                selectedKey={sortKey}
                onClose={() => setIsSortSheetOpen(false)}
                onSelect={setSortKey}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    content: {
        flex: 1,
        marginTop: pv(20),
    },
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
        gap: ps(6),
        paddingHorizontal: ps(12),
        paddingVertical: pv(10),
        borderWidth: 1,
        borderRadius: ps(8),
    },
    sortChipText: {
        fontSize: pf(12),
    },
    arrowWrap: {
        alignSelf: 'stretch',
        alignItems: 'center',
        justifyContent: 'center',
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
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: pv(320),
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
        lineHeight: pv(16),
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

export default InviteeDetailTab
