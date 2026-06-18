import { useCallback, useEffect, useMemo, useRef } from 'react'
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

export const INVITE_SORT_OPTION_KEYS = [
    { key: 'time_desc', labelKey: 'invite_sort_time_desc' },
    { key: 'time_asc', labelKey: 'invite_sort_time_asc' },
    { key: 'earnings_desc', labelKey: 'invite_sort_earnings_desc' },
    { key: 'earnings_asc', labelKey: 'invite_sort_earnings_asc' },
]

export const getInviteSortOptions = (t) =>
    INVITE_SORT_OPTION_KEYS.map(({ key, labelKey }) => ({
        key,
        label: t(labelKey),
    }))

/** @deprecated Use getInviteSortOptions(t) instead */
export const INVITE_SORT_OPTIONS = INVITE_SORT_OPTION_KEYS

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
    const { t } = useTranslation()
    const sheetRef = useRef(null)
    const isSheetVisibleRef = useRef(false)
    const sortOptions = useMemo(() => getInviteSortOptions(t), [t])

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
            name="inviteSortFilter"
            scrollEnabled={false}
            enableDynamicSizing
            handleChanges={handleSheetChanges}
            handleDismiss={handleSheetDismiss}
        >
            <View className="w-full">
                {sortOptions.map((item) => {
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
