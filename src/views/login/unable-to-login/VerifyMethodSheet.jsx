import React, { useCallback, useEffect, useRef } from 'react'
import { View, Pressable, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import BottomCard from '@/components/BottomCard'
import VerifyMethodSelectedIcon from '@/assets/icon/forgot-password/VerifyMethodSelectedIcon'
import { VISIBLE_VERIFY_METHOD_OPTIONS } from './constants'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const styles = StyleSheet.create({
    title: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(22),
        marginTop: proportionalVerticalScale(12),
        marginBottom: proportionalVerticalScale(16),
        textAlign: 'center',
    },
    optionRow: {
        borderRadius: proportionalScale(12),
        paddingHorizontal: proportionalScale(16),
        paddingVertical: proportionalVerticalScale(18),
        marginBottom: proportionalVerticalScale(12),
        minHeight: proportionalVerticalScale(64),
        gap: proportionalScale(12),
    },
    optionText: {
        fontSize: proportionalFontScale(15),
        lineHeight: proportionalVerticalScale(20),
        flex: 1,
    },
})

const VerifyMethodSheet = ({ isOpen, selectedMethod, onClose, onSelect }) => {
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
        (id) => {
            onSelect?.(id)
            sheetRef.current?.close()
        },
        [onSelect],
    )

    return (
        <BottomCard
            ref={sheetRef}
            name="emailUnavailableVerifyMethod"
            scrollEnabled={false}
            enableDynamicSizing
            handleChanges={handleSheetChanges}
            handleDismiss={handleSheetDismiss}
        >
            <AppText className="text-[--color-text]" style={styles.title} fontFamily="medium">
                {t('unable_login_select_verify_method')}
            </AppText>

            {VISIBLE_VERIFY_METHOD_OPTIONS.map((option) => {
                const selected = option.id === selectedMethod
                const LeftIcon = option.Icon
                return (
                    <Pressable
                        key={option.id}
                        onPress={() => handleSelect(option.id)}
                        className="flex-row items-center justify-between border border-[--color-border-line] bg-[--color-background-primary50]"
                        style={styles.optionRow}
                    >
                        <LeftIcon size={proportionalScale(24)} />
                        <AppText
                            className="text-[--color-text]"
                            style={styles.optionText}
                            fontFamily="medium"
                        >
                            {t(option.titleKey)}
                        </AppText>
                        {selected ? (
                            <VerifyMethodSelectedIcon size={proportionalScale(16)} />
                        ) : (
                            <View style={{ width: proportionalScale(16) }} />
                        )}
                    </Pressable>
                )
            })}
        </BottomCard>
    )
}

export default VerifyMethodSheet
