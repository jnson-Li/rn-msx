import React from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import AppText from '@/components/AppText'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const ContractRecordCard = ({ titleLeft, titleRight, rows = [], action }) => {
    return (
        <View style={styles.card}>
            <View style={styles.header}>
                <View style={styles.headerLeft}>{titleLeft}</View>
                {action ? (
                    <Pressable
                        style={styles.actionButton}
                        className="bg-[--color-background-primary100]"
                        disabled={action.disabled}
                        onPress={action.onPress}
                    >
                        <AppText
                            className="text-[--color-text]"
                            style={styles.actionText}
                            fontFamily="medium"
                        >
                            {action.label}
                        </AppText>
                    </Pressable>
                ) : titleRight ? (
                    <View>{titleRight}</View>
                ) : null}
            </View>
            {rows.map((row) => (
                <View key={row.label} style={styles.row}>
                    <AppText className="text-[--color-text-subtle]" style={styles.label}>
                        {row.label}
                    </AppText>
                    <AppText
                        className={row.valueClassName || 'text-[--color-text]'}
                        style={styles.value}
                        fontFamily={row.fontFamily || 'medium'}
                        useFontForAllLanguages
                    >
                        {row.value}
                    </AppText>
                </View>
            ))}
        </View>
    )
}

const styles = StyleSheet.create({
    card: {
        paddingVertical: proportionalVerticalScale(14),
        gap: proportionalVerticalScale(8),
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: proportionalVerticalScale(2),
        gap: proportionalScale(12),
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(8),
        flexShrink: 1,
    },
    actionButton: {
        borderRadius: proportionalScale(4),
        paddingHorizontal: proportionalScale(12),
        paddingVertical: proportionalVerticalScale(4),
    },
    actionText: {
        fontSize: proportionalFontScale(13),
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: proportionalScale(12),
    },
    label: {
        fontSize: proportionalFontScale(13),
        flex: 1,
    },
    value: {
        fontSize: proportionalFontScale(13),
        textAlign: 'right',
        flexShrink: 1,
    },
})

export default ContractRecordCard
