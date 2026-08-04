import React from 'react'
import { View, StyleSheet } from 'react-native'
import SkeletonLoading from 'expo-skeleton-loading'
import { useSelector } from 'react-redux'
import { proportionalFontScale, proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'

const LOGGED_IN_ROWS = 3
const LOGGED_OUT_ROWS = 3

const styles = StyleSheet.create({
    sectionHeader: {
        height: proportionalVerticalScale(44),
        justifyContent: 'center',
        paddingHorizontal: proportionalScale(20),
        borderBottomWidth: 1,
    },
    sectionTitleBar: {
        height: proportionalFontScale(12),
        borderRadius: proportionalScale(4),
        width: '30%',
    },
    sectionGap: {
        height: proportionalVerticalScale(12),
    },
    listItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: proportionalScale(20),
        paddingVertical: proportionalVerticalScale(20),
        borderBottomWidth: 1,
        gap: proportionalScale(12),
    },
    itemLeft: {
        flex: 1,
        gap: proportionalVerticalScale(4),
    },
    itemTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(8),
        flexWrap: 'wrap',
    },
    icon: {
        width: proportionalScale(20),
        height: proportionalScale(20),
        borderRadius: proportionalScale(10),
    },
    deviceNameBar: {
        height: proportionalFontScale(16),
        borderRadius: proportionalScale(4),
    },
    currentBadgeBar: {
        height: proportionalVerticalScale(14),
        borderRadius: proportionalScale(4),
        width: proportionalScale(36),
    },
    itemMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(10),
    },
    metaBar: {
        height: proportionalFontScale(12),
        borderRadius: proportionalScale(4),
    },
    logoutBtnBar: {
        height: proportionalVerticalScale(20),
        borderRadius: proportionalScale(100),
        width: proportionalScale(48),
    },
    arrowBar: {
        width: proportionalScale(12),
        height: proportionalScale(12),
        borderRadius: proportionalScale(2),
    },
})

function LoggedInSkeletonRow({ bg }) {
    return (
        <View style={styles.listItem} className="border-b border-[--color-border-line]">
            <View style={styles.itemLeft}>
                <View style={styles.itemTitleRow}>
                    <View style={[styles.icon, { backgroundColor: bg }]} />
                    <View style={[styles.deviceNameBar, { backgroundColor: bg, width: '45%' }]} />
                    <View style={[styles.currentBadgeBar, { backgroundColor: bg }]} />
                </View>
                <View style={styles.itemMeta}>
                    <View style={[styles.metaBar, { backgroundColor: bg, width: '30%' }]} />
                    <View style={[styles.metaBar, { backgroundColor: bg, width: '25%' }]} />
                </View>
            </View>
            <View style={[styles.logoutBtnBar, { backgroundColor: bg }]} />
        </View>
    )
}

function LoggedOutSkeletonRow({ bg }) {
    return (
        <View style={styles.listItem} className="border-b border-[--color-border-line]">
            <View style={styles.itemLeft}>
                <View style={styles.itemTitleRow}>
                    <View style={[styles.icon, { backgroundColor: bg }]} />
                    <View style={[styles.deviceNameBar, { backgroundColor: bg, width: '50%' }]} />
                </View>
                <View style={styles.itemMeta}>
                    <View style={[styles.metaBar, { backgroundColor: bg, width: '30%' }]} />
                    <View style={[styles.metaBar, { backgroundColor: bg, width: '25%' }]} />
                </View>
            </View>
            <View style={[styles.arrowBar, { backgroundColor: bg }]} />
        </View>
    )
}

/**
 * 设备管理页骨架屏（已登录 + 已退出设备）
 */
export default function DeviceManagementSkeleton() {
    const theme = useSelector((state) => state.user.theme)
    const background = theme === 'dark' ? '#1a1a1a' : '#f0f0f0'
    const highlight = theme === 'dark' ? '#2a2a2a' : '#e0e0e0'

    return (
        <SkeletonLoading background={background} highlight={highlight}>
            <View>
                {/* 已登录设备区 */}
                <View style={styles.sectionHeader} className="border-b border-[--color-border-line]">
                    <View style={[styles.sectionTitleBar, { backgroundColor: background }]} />
                </View>
                {Array.from({ length: LOGGED_IN_ROWS }).map((_, i) => (
                    <LoggedInSkeletonRow key={`in-${i}`} bg={background} />
                ))}

                <View style={styles.sectionGap} />

                {/* 已退出设备区 */}
                <View style={styles.sectionHeader} className="border-b border-[--color-border-line]">
                    <View style={[styles.sectionTitleBar, { backgroundColor: background }]} />
                </View>
                {Array.from({ length: LOGGED_OUT_ROWS }).map((_, i) => (
                    <LoggedOutSkeletonRow key={`out-${i}`} bg={background} />
                ))}
            </View>
        </SkeletonLoading>
    )
}
