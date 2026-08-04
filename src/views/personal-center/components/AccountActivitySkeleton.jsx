import React from 'react'
import { View, StyleSheet } from 'react-native'
import SkeletonLoading from 'expo-skeleton-loading'
import { useSelector } from 'react-redux'
import { proportionalFontScale, proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'

const SKELETON_ROWS = 5

const styles = StyleSheet.create({
    listItem: {
        paddingHorizontal: proportionalScale(20),
        paddingVertical: proportionalVerticalScale(20),
        borderBottomWidth: 1,
        gap: proportionalVerticalScale(16),
    },
    itemHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(8),
    },
    icon: {
        width: proportionalScale(20),
        height: proportionalScale(20),
        borderRadius: proportionalScale(10),
    },
    titleBar: {
        height: proportionalFontScale(16),
        borderRadius: proportionalScale(4),
    },
    detailList: {
        gap: proportionalVerticalScale(12),
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    labelBar: {
        height: proportionalFontScale(12),
        borderRadius: proportionalScale(4),
    },
    valueBar: {
        height: proportionalFontScale(12),
        borderRadius: proportionalScale(4),
    },
})

function SkeletonRow({ bg }) {
    return (
        <View style={styles.listItem} className="border-b border-[--color-border-line]">
            <View style={styles.itemHeader}>
                <View style={[styles.icon, { backgroundColor: bg }]} />
                <View style={[styles.titleBar, { backgroundColor: bg, width: '55%' }]} />
            </View>
            <View style={styles.detailList}>
                <View style={styles.detailRow}>
                    <View style={[styles.labelBar, { backgroundColor: bg, width: '28%' }]} />
                    <View style={[styles.valueBar, { backgroundColor: bg, width: '50%' }]} />
                </View>
                <View style={styles.detailRow}>
                    <View style={[styles.labelBar, { backgroundColor: bg, width: '32%' }]} />
                    <View style={[styles.valueBar, { backgroundColor: bg, width: '45%' }]} />
                </View>
                <View style={styles.detailRow}>
                    <View style={[styles.labelBar, { backgroundColor: bg, width: '28%' }]} />
                    <View style={[styles.valueBar, { backgroundColor: bg, width: '40%' }]} />
                </View>
            </View>
        </View>
    )
}

/**
 * 账户活动列表骨架屏（登录历史 / 安全操作历史共用）
 */
export default function AccountActivitySkeleton() {
    const theme = useSelector((state) => state.user.theme)
    const background = theme === 'dark' ? '#1a1a1a' : '#f0f0f0'
    const highlight = theme === 'dark' ? '#2a2a2a' : '#e0e0e0'

    return (
        <SkeletonLoading background={background} highlight={highlight}>
            <View>
                {Array.from({ length: SKELETON_ROWS }).map((_, index) => (
                    <SkeletonRow key={index} bg={background} />
                ))}
            </View>
        </SkeletonLoading>
    )
}
