import React from 'react'
import { View, StyleSheet } from 'react-native'
import SkeletonLoading from 'expo-skeleton-loading'
import { useSelector } from 'react-redux'
import { proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'

const INFO_ROW_COUNT = 6

export default function IpoRecordDetailSkeleton({ rows = INFO_ROW_COUNT }) {
    const theme = useSelector((state) => state.user.theme)
    const bg = theme === 'dark' ? '#1a1a1a' : '#f0f0f0'
    const highlight = theme === 'dark' ? '#2a2a2a' : '#e0e0e0'

    return (
        <SkeletonLoading background={bg} highlight={highlight}>
            <View style={styles.container}>
                <View style={styles.summary}>
                    <View style={[styles.amount, { backgroundColor: bg }]} />
                    <View style={[styles.status, { backgroundColor: bg }]} />
                </View>
                <View style={styles.infoBlock}>
                    {Array.from({ length: rows }).map((_, index) => (
                        <View key={index} style={styles.infoRow}>
                            <View style={[styles.label, { backgroundColor: bg }]} />
                            <View style={[styles.value, { backgroundColor: bg }]} />
                        </View>
                    ))}
                </View>
            </View>
        </SkeletonLoading>
    )
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: proportionalScale(20),
        paddingTop: proportionalVerticalScale(39),
        gap: proportionalVerticalScale(29),
    },
    summary: {
        alignItems: 'center',
        gap: proportionalVerticalScale(4),
    },
    amount: {
        width: proportionalScale(200),
        height: proportionalVerticalScale(28),
        borderRadius: proportionalScale(4),
    },
    status: {
        width: proportionalScale(88),
        height: proportionalVerticalScale(16),
        borderRadius: proportionalScale(4),
    },
    infoBlock: {
        gap: proportionalVerticalScale(12),
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    label: {
        width: proportionalScale(72),
        height: proportionalVerticalScale(14),
        borderRadius: proportionalScale(4),
    },
    value: {
        width: proportionalScale(120),
        height: proportionalVerticalScale(14),
        borderRadius: proportionalScale(4),
    },
})
