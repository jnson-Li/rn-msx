import { Pressable, StyleSheet, View } from 'react-native'
import AppText from '@/components/AppText'
import ChevronDownIcon from '@/assets/icon/ChevronDownIcon'

const styles = StyleSheet.create({
    centerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 8,
        gap: 12,
    },
    recordRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    centerTrigger: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: 36,
        paddingHorizontal: 12,
        gap: 8,
        minWidth: 96,
    },
    recordTrigger: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 36,
        paddingHorizontal: 12,
        gap: 8,
    },
})

export default function CardCouponFilterBar({
    variant = 'center',
    typeLabel,
    statusLabel,
    onPressType,
    onPressStatus,
}) {
    const isRecord = variant === 'record'

    const renderTrigger = (label, onPress) => (
        <Pressable
            onPress={onPress}
            style={isRecord ? styles.recordTrigger : styles.centerTrigger}
            className={
                isRecord
                    ? 'rounded-[8px] h-[36px] border border-[--color-border-line] bg-[--bg-color]'
                    : 'rounded-[8px] h-[36px] border border-[--color-border-line]'
            }
        >
            <AppText
                className={`text-[--color-text] ${isRecord ? 'text-[12px]' : 'flex-1 text-[13px]'}`}
                fontFamily="regular"
                numberOfLines={1}
            >
                {label}
            </AppText>
            <ChevronDownIcon width={isRecord ? 12 : 9} height={isRecord ? 12 : 6} />
        </Pressable>
    )

    if (isRecord) {
        return <View style={styles.recordRow}>{renderTrigger(typeLabel, onPressType)}</View>
    }

    return (
        <View style={styles.centerRow} className="bg-[--bg-color]">
            {renderTrigger(typeLabel, onPressType)}
            {renderTrigger(statusLabel, onPressStatus)}
        </View>
    )
}
