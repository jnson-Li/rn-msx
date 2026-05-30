import React from 'react'
import { View, StyleSheet } from 'react-native'
import SkeletonLoading from 'expo-skeleton-loading'
import { useSelector } from 'react-redux'
import { proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)

const ROW_COUNT = 5
const INFO_ROW_COUNT = 4

function SkeletonCard({ bg }) {
    return (
        <View style={styles.card}>
            <View style={styles.headerRow}>
                <View style={styles.headerLeft}>
                    <View style={[styles.badge, { backgroundColor: bg }]} />
                    <View style={[styles.title, { backgroundColor: bg }]} />
                </View>
                <View style={[styles.actionBtn, { backgroundColor: bg }]} />
            </View>
            {Array.from({ length: INFO_ROW_COUNT }).map((_, index) => (
                <View key={index} style={styles.infoRow}>
                    <View style={[styles.infoLabel, { backgroundColor: bg }]} />
                    <View style={[styles.infoValue, { backgroundColor: bg }]} />
                </View>
            ))}
        </View>
    )
}

export default function TradeOrdersListSkeleton({ rows = ROW_COUNT, includeHorizontalPadding = true }) {
    const theme = useSelector((state) => state.user.theme)
    const bg = theme === 'dark' ? '#1a1a1a' : '#f0f0f0'
    const highlight = theme === 'dark' ? '#2a2a2a' : '#e0e0e0'

    return (
        <SkeletonLoading background={bg} highlight={highlight}>
            <View
                style={[
                    styles.container,
                    !includeHorizontalPadding && styles.containerNoHorizontalPadding,
                ]}
            >
                {Array.from({ length: rows }).map((_, index) => (
                    <React.Fragment key={index}>
                        <SkeletonCard bg={bg} />
                        {index < rows - 1 ? <View style={styles.separator} /> : null}
                    </React.Fragment>
                ))}
            </View>
        </SkeletonLoading>
    )
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: scaleUp(16),
        paddingTop: scaleUpVertical(8),
        paddingBottom: scaleUpVertical(16),
    },
    containerNoHorizontalPadding: {
        paddingHorizontal: 0,
    },
    card: {
        paddingVertical: scaleUpVertical(16),
        gap: scaleUpVertical(10),
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: scaleUpVertical(6),
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scaleUp(8),
        flex: 1,
    },
    badge: {
        width: scaleUp(36),
        height: scaleUpVertical(20),
        borderRadius: scaleUp(4),
    },
    title: {
        width: scaleUp(120),
        height: scaleUpVertical(16),
        borderRadius: scaleUp(4),
    },
    actionBtn: {
        width: scaleUp(56),
        height: scaleUpVertical(24),
        borderRadius: scaleUp(4),
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    infoLabel: {
        width: scaleUp(88),
        height: scaleUpVertical(14),
        borderRadius: scaleUp(4),
    },
    infoValue: {
        width: scaleUp(72),
        height: scaleUpVertical(14),
        borderRadius: scaleUp(4),
    },
    separator: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(255,255,255,0.06)',
    },
})
