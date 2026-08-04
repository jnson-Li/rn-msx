import React, { forwardRef, useCallback, useImperativeHandle, useRef, useState } from 'react'
import { StyleSheet, TextInput, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'

import BottomCard from '@/components/BottomCard'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import { HStack, VStack } from '@/components/ui'
import { useToast } from '@/hooks/useToast.jsx'
import useRefreshUserProfile from '@/hooks/useRefreshUserProfile'
import { bindInviteCode } from '@/api/invite'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const styles = StyleSheet.create({
    sheetContent: {
        paddingTop: proportionalVerticalScale(4),
    },
    sheetTitle: {
        fontSize: proportionalFontScale(16),
        fontWeight: '500',
        textAlign: 'center',
        marginBottom: proportionalVerticalScale(16),
    },
    input: {
        borderRadius: proportionalScale(10),
        paddingHorizontal: proportionalScale(20),
        paddingVertical: proportionalVerticalScale(12),
        height: proportionalVerticalScale(42),
        fontSize: proportionalFontScale(14),
        fontWeight: '500',
    },
    tipText: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(22),
    },
    tips: {
        marginTop: proportionalVerticalScale(16),
    },
    buttonRow: {
        flexDirection: 'row',
        gap: proportionalScale(17),
        marginTop: proportionalVerticalScale(12),
        paddingTop: proportionalVerticalScale(12),
    },
    authButton: {
        height: proportionalVerticalScale(44),
    },
    authButtonText: {
        fontSize: proportionalFontScale(16),
        fontWeight: '500',
    },
})

function InviteCodeBindSheet({ onBindSuccess }, ref) {
    const { t } = useTranslation()
    const toast = useToast()
    const refreshUserProfile = useRefreshUserProfile()
    const theme = useSelector((state) => state.user.theme)
    const bottomSheetRef = useRef(null)
    const [inviteCodeInput, setInviteCodeInput] = useState('')
    const [bindingInviteCode, setBindingInviteCode] = useState(false)

    useImperativeHandle(ref, () => ({
        open: () => {
            setInviteCodeInput('')
            bottomSheetRef.current?.open()
        },
        close: () => bottomSheetRef.current?.close(),
    }))

    const handleBindInviteCode = useCallback(async () => {
        const code = inviteCodeInput.trim()
        if (!code || bindingInviteCode) return

        setBindingInviteCode(true)
        try {
            const res = await bindInviteCode({ invite_code: code })
            if (res?.extra?.code !== 0) {
                toast.show({
                    message: res?.extra?.msg || t('commonall_resultpage_tag_failed'),
                    type: 'error',
                })
                return
            }
            toast.show({
                message: t('personal_center_invite_code_bind_success'),
                type: 'success',
            })
            await refreshUserProfile()
            bottomSheetRef.current?.close()
            setInviteCodeInput('')
            onBindSuccess?.(code)
        } catch (error) {
            toast.show({
                message: t('commonall_resultpage_tag_failed'),
                type: 'error',
            })
        } finally {
            setBindingInviteCode(false)
        }
    }, [bindingInviteCode, inviteCodeInput, onBindSuccess, t, toast])

    return (
        <BottomCard ref={bottomSheetRef} scrollEnabled={false}>
            <View style={styles.sheetContent}>
                <AppText
                    className="text-[--color-text]"
                    style={styles.sheetTitle}
                    fontFamily="medium"
                >
                    {t('personal_center_invite_code_input_title')}
                </AppText>
                <TextInput
                    value={inviteCodeInput}
                    onChangeText={setInviteCodeInput}
                    placeholder={t('personal_center_invite_code_placeholder')}
                    placeholderTextColor="#999"
                    style={[
                        styles.input,
                        {
                            backgroundColor:
                                theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(250,250,250,1)',
                            color: theme === 'dark' ? '#fff' : '#000',
                        },
                    ]}
                />
                <VStack style={styles.tips} className="gap-1">
                    <AppText
                        className="text-[--color-text-subtle]"
                        style={styles.tipText}
                        fontFamily="regular"
                    >
                        {t('personal_center_invite_code_tip_1')}
                    </AppText>
                    <AppText
                        className="text-[--color-text-subtle]"
                        style={styles.tipText}
                        fontFamily="regular"
                    >
                        {t('personal_center_invite_code_tip_2')}
                    </AppText>
                    <AppText
                        className="text-[--color-text-subtle]"
                        style={styles.tipText}
                        fontFamily="regular"
                    >
                        {t('personal_center_invite_code_tip_3')}
                    </AppText>
                </VStack>
                <HStack style={styles.buttonRow}>
                    <AppButton
                        className="flex-1 rounded-full"
                        style={styles.authButton}
                        textStyle={styles.authButtonText}
                        textClassName="font-medium"
                        onPress={() => bottomSheetRef.current?.close()}
                        type="gray"
                    >
                        {t('colisting_general_btn_cancel')}
                    </AppButton>
                    <AppButton
                        className="flex-1 rounded-full"
                        style={styles.authButton}
                        textStyle={styles.authButtonText}
                        textClassName="font-medium"
                        onPress={handleBindInviteCode}
                        disabled={!inviteCodeInput.trim() || bindingInviteCode}
                        loading={bindingInviteCode}
                        type="contrast"
                    >
                        {t('personal_center_invite_code_bind')}
                    </AppButton>
                </HStack>
            </View>
        </BottomCard>
    )
}

export default forwardRef(InviteCodeBindSheet)
