import React from 'react'
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native'
import { Controller } from 'react-hook-form'

import AppText from '@/components/AppText'
import FormInput from '@/components/FormInput'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const maskEmail = (email) => {
    if (typeof email !== 'string') return ''

    const [name, domain] = email.split('@')
    if (!name || !domain) return email
    if (name.length <= 4) return `${'*'.repeat(name.length)}@${domain}`

    return `${name.slice(0, name.length - 4)}****@${domain}`
}

export default function LoginEmailCodeField({
    control,
    errors,
    clearErrors,
    email,
    tLocal,
    codeLoading,
    countdown,
    hasSentCode,
    onSendCode,
}) {
    return (
        <>
            <AppText
                className="pb-8 text-[14px] text-[--color-text-weak]"
                style={styles.descriptionText}
                fontFamily="regular"
                useFontForAllLanguages
            >
                {`${tLocal.stonks_input_email_2} ${maskEmail(email)} ${tLocal.stonks_received_verification_code}`}
            </AppText>

            <Controller
                control={control}
                name="code"
                rules={{
                    validate: (value) => /^\d{6}$/.test(value || '') || tLocal.login_code_check,
                }}
                render={({ field: { onChange, onBlur, value } }) => (
                    <FormInput
                        label={tLocal.security_email_code}
                        value={value}
                        onChangeText={(text) => {
                            onChange(text)
                            if (!String(text || '').trim()) clearErrors?.('code')
                        }}
                        onBlur={onBlur}
                        placeholder={tLocal.stonks_input_captcha}
                        keyboardType="number-pad"
                        error={
                            value?.trim() && errors?.code?.message
                                ? String(errors.code.message)
                                : undefined
                        }
                        rightIcon={
                            codeLoading ? (
                                <ActivityIndicator size="small" />
                            ) : (
                                <Pressable
                                    className={`rounded-lg px-2 py-2 ${
                                        countdown > 0
                                            ? 'bg-[--color-text-placeholder]'
                                            : 'bg-[--color-text-green]'
                                    }`}
                                    style={styles.sendCodeButton}
                                    onPress={() => {
                                        if (countdown > 0) return
                                        onSendCode?.()
                                    }}
                                >
                                    <AppText
                                        className={`text-[12px] font-medium ${
                                            countdown > 0
                                                ? 'text-[--color-text-subtle]'
                                                : 'text-[#000]'
                                        }`}
                                        style={styles.sendCodeText}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {countdown > 0
                                            ? `${tLocal.login_code_time + countdown}S`
                                            : hasSentCode
                                              ? tLocal.login_resend_code
                                              : tLocal.login_send_code}
                                    </AppText>
                                </Pressable>
                            )
                        }
                        labelStyle={styles.label}
                        inputWrapperStyle={styles.inputWrapper}
                        inputStyle={styles.inputText}
                        errorStyle={styles.errorText}
                    />
                )}
            />
        </>
    )
}

const styles = StyleSheet.create({
    descriptionText: {
        paddingTop: proportionalVerticalScale(8),
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(22),
    },
    label: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(20),
    },
    inputWrapper: {
        minHeight: proportionalVerticalScale(48),
        borderRadius: proportionalScale(12),
        paddingHorizontal: proportionalScale(12),
    },
    inputText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(22),
    },
    errorText: {
        marginTop: proportionalVerticalScale(8),
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalVerticalScale(18),
    },
    sendCodeButton: {
        borderRadius: proportionalScale(8),
        paddingHorizontal: proportionalScale(8),
        paddingVertical: proportionalVerticalScale(8),
    },
    sendCodeText: {
        fontSize: proportionalFontScale(12),
    },
})
