import { useCallback, useEffect, useRef } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import BottomCard from '@/components/BottomCard'
import ChooseIcon from '@/assets/icon/trade/ChooseIcon'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const styles = StyleSheet.create({
    sheetTitle: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
        textAlign: 'center',
        marginBottom: proportionalVerticalScale(18),
    },
    sheetOptionRow: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: proportionalVerticalScale(14),
    },
    sheetOptionText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
    },
})

export default function CardFilterSheet({ isOpen, sheetType, options, selectedKey, onClose, onSelect }) {
    const { t } = useTranslation()
    const sheetRef = useRef(null)
    const isSheetVisibleRef = useRef(false)

    const title =
        sheetType === 'type'
            ? t('card_center_filter_type_title')
            : t('card_center_filter_status_title')

    useEffect(() => {
        if (isOpen) {
            const frame = requestAnimationFrame(() => {
                sheetRef.current?.open()
            })
            return () => cancelAnimationFrame(frame)
        }
        if (isSheetVisibleRef.current) {
            sheetRef.current?.close()
        }
    }, [isOpen])

    const handleSheetChanges = useCallback(
        (visible) => {
            isSheetVisibleRef.current = visible
            if (!visible) onClose?.()
        },
        [onClose],
    )

    const handleSheetDismiss = useCallback(() => {
        isSheetVisibleRef.current = false
        onClose?.()
    }, [onClose])

    const handleSelect = useCallback(
        (key) => {
            sheetRef.current?.close()
            onSelect?.(key)
            onClose?.()
        },
        [onClose, onSelect],
    )

    return (
        <BottomCard
            ref={sheetRef}
            name={`cardFilter-${sheetType ?? 'default'}`}
            scrollEnabled={false}
            enableDynamicSizing
            handleChanges={handleSheetChanges}
            handleDismiss={handleSheetDismiss}
        >
            <AppText
                className="text-[--color-text]"
                style={styles.sheetTitle}
                fontFamily="medium"
            >
                {title}
            </AppText>

            <View className="w-full">
                {options.map((item) => {
                    const isSelected = item.key === selectedKey

                    return (
                        <Pressable
                            key={item.key}
                            style={styles.sheetOptionRow}
                            onPress={() => handleSelect(item.key)}
                        >
                            <AppText
                                className="text-[--color-text]"
                                style={styles.sheetOptionText}
                                fontFamily="medium"
                            >
                                {item.label}
                            </AppText>
                            {isSelected ? <ChooseIcon size={proportionalScale(16)} /> : null}
                        </Pressable>
                    )
                })}
            </View>
        </BottomCard>
    )
}
