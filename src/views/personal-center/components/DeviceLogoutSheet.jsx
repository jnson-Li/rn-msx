import React, { forwardRef, useImperativeHandle, useRef } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import BottomCard from '@/components/BottomCard'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import CloseIconX from '@/assets/icon/CloseXIcon'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const styles = StyleSheet.create({
    sheetContent: {
        paddingTop: proportionalVerticalScale(4),
    },
    sheetHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: proportionalVerticalScale(20),
    },
    sheetTitle: {
        fontSize: proportionalFontScale(20),
        lineHeight: proportionalFontScale(20),
        fontWeight: '600',
        flex: 1,
        paddingRight: proportionalScale(12),
    },
    infoBlock: {
        gap: proportionalVerticalScale(8),
        marginBottom: proportionalVerticalScale(24),
    },
    infoText: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
    },
    authButton: {
        height: proportionalVerticalScale(44),
    },
    authButtonText: {
        fontSize: proportionalFontScale(16),
        fontWeight: '500',
    },
})

function DeviceLogoutSheet({ device, onConfirm, loading = false }, ref) {
    const { t } = useTranslation()
    const bottomSheetRef = useRef(null)

    useImperativeHandle(ref, () => ({
        open: () => bottomSheetRef.current?.open(),
        close: () => bottomSheetRef.current?.close(),
    }))

    return (
        <BottomCard ref={bottomSheetRef} scrollEnabled={false}>
            <View style={styles.sheetContent}>
                <View style={styles.sheetHeader}>
                    <AppText
                        className="text-[--color-text]"
                        style={styles.sheetTitle}
                        fontFamily="medium"
                    >
                        {t('personal_center_confirm_logout_device_title')}
                    </AppText>
                    <Pressable
                        onPress={() => bottomSheetRef.current?.close()}
                        hitSlop={8}
                        disabled={loading}
                    >
                        <CloseIconX size={proportionalScale(22)} />
                    </Pressable>
                </View>

                <View style={styles.infoBlock}>
                    <AppText
                        className="text-[--color-text-weak]"
                        style={styles.infoText}
                        fontFamily="regular"
                    >
                        {t('personal_center_logout_device_label')}: {device?.device_name || '--'}
                    </AppText>
                    <AppText
                        className="text-[--color-text-weak]"
                        style={styles.infoText}
                        fontFamily="regular"
                    >
                        {t('personal_center_logout_device_note')}
                    </AppText>
                </View>

                <AppButton
                    className="rounded-full"
                    style={styles.authButton}
                    textStyle={styles.authButtonText}
                    textClassName="font-medium"
                    loading={loading}
                    onPress={() => onConfirm?.(device)}
                    type="contrast"
                >
                    {t('ok_component_okline_common_confirm')}
                </AppButton>
            </View>
        </BottomCard>
    )
}

export default forwardRef(DeviceLogoutSheet)
