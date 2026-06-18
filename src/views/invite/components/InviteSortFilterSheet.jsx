import { useCallback, useEffect, useRef } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import AppText from '@/components/AppText'
import BottomCard from '@/components/BottomCard'
import CloseIcon from '@/assets/icon/CloseIcon'
import ChooseIcon from '@/assets/icon/trade/ChooseIcon'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

export const INVITE_SORT_OPTIONS = [
    { key: 'time_desc', label: '时间从近到远' },
    { key: 'time_asc', label: '时间从远到近' },
    { key: 'earnings_desc', label: '收益从高到低' },
    { key: 'earnings_asc', label: '收益从低到高' },
]

const styles = StyleSheet.create({
    sheetHeader: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        marginBottom: proportionalVerticalScale(8),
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

export default function InviteSortFilterSheet({ isOpen, selectedKey, onClose, onSelect }) {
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

    const handleClose = useCallback(() => {
        sheetRef.current?.close()
    }, [])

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
            name="inviteSortFilter"
            scrollEnabled={false}
            enableDynamicSizing
            handleChanges={handleSheetChanges}
            handleDismiss={handleSheetDismiss}
        >
            <View className="w-full">
                {INVITE_SORT_OPTIONS.map((item) => {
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
                                useFontForAllLanguages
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
