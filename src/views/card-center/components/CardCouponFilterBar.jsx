import { Pressable, StyleSheet, View } from 'react-native'
import AppText from '@/components/AppText'
import DownArrow from '@/assets/icon/DownArrow'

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
    arrowWrap: {
        alignSelf: 'stretch',
        alignItems: 'center',
        justifyContent: 'center',
    },
})

export default function CardCouponFilterBar({
    variant = 'center',
    typeLabel,
    statusLabel,
    onPressType,
    onPressStatus,
    activeSheet,
}) {
    const isRecord = variant === 'record'

    const renderTrigger = (label, onPress, sheetKey) => {
        const isOpen = activeSheet === sheetKey
        return (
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
                    className={`text-[--color-text] ${isRecord ? 'text-[12px]' : 'flex-1 text-[12px]'}`}
                    fontFamily="regular"
                    numberOfLines={1}
                >
                    {label}
                </AppText>
                <View style={styles.arrowWrap}>
                    <DownArrow
                        width={12}
                        height={12}
                        style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }}
                    />
                </View>
            </Pressable>
        )
    }

    if (isRecord) {
        return <View style={styles.recordRow}>{renderTrigger(typeLabel, onPressType, 'type')}</View>
    }

    return (
        <View style={styles.centerRow} className="bg-[--bg-color]">
            {renderTrigger(typeLabel, onPressType, 'type')}
            {renderTrigger(statusLabel, onPressStatus, 'status')}
        </View>
    )
}
