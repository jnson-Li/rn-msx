import { useCallback, useEffect, useRef } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import BottomCard from '@/components/BottomCard'
import ChooseIcon from '@/assets/icon/trade/ChooseIcon'
import { scale } from '@/utils/size-matters'

const styles = StyleSheet.create({
    sheetTitle: {
        fontSize: scale(16),
        marginTop: scale(12),
        marginBottom: scale(16),
    },
    sheetOptionRow: {
        paddingVertical: scale(16),
    },
    sheetOptionText: {
        fontSize: scale(14),
    },
})

export default function MessageFilterPopup({ isOpen, options, selectedKey, onClose, onSelect }) {
    const { t } = useTranslation()
    const sheetRef = useRef(null)
    const isSheetVisibleRef = useRef(false)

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
            onSelect?.(key)
            sheetRef.current?.close()
        },
        [onSelect],
    )

    return (
        <BottomCard
            ref={sheetRef}
            name="messageFilter"
            scrollEnabled={false}
            enableDynamicSizing
            handleChanges={handleSheetChanges}
            handleDismiss={handleSheetDismiss}
        >
            <AppText className="text-[--color-text] text-center" style={styles.sheetTitle} fontFamily="medium">
                {t('msg_center_filter_title')}
            </AppText>

            <View className="w-full">
                {options.map((item) => {
                    const isSelected = item.key === selectedKey

                    return (
                        <Pressable
                            key={item.key}
                            className="flex-row justify-between items-center"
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
                            {isSelected ? <ChooseIcon size={scale(16)} /> : null}
                        </Pressable>
                    )
                })}
            </View>
        </BottomCard>
    )
}
