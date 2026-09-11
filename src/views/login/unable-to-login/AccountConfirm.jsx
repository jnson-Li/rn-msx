import React, { useState } from 'react'
import {
    View,
    Pressable,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Controller, useForm } from 'react-hook-form'
import { useNavigation } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import FormInput from '@/components/FormInput'
import Icon from '@/components/Icon'
import LoginBack from '@/assets/icon/LoginBack'
import { HStack } from '@/components/ui'
import { useToast } from '@/hooks/useToast.jsx'
import { showCustomerService } from '@/utils/intercom'
import { confirmEmailUnavailableAccount } from '@/api/email-unavailable'
import { ConfirmOutcome, mapConfirmResponse } from './confirmOutcome'
import UnableSelfServeModal from './UnableSelfServeModal'
import { VerifyMethod } from './constants'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        paddingHorizontal: proportionalScale(20),
        paddingTop: proportionalVerticalScale(16),
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: proportionalVerticalScale(24),
    },
    navTitle: {
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalVerticalScale(25),
    },
    title: {
        fontSize: proportionalFontScale(22),
        lineHeight: proportionalVerticalScale(32),
        marginTop: proportionalVerticalScale(24),
    },
    subtitle: {
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalVerticalScale(17),
        marginTop: proportionalVerticalScale(4),
    },
    formSection: {
        marginTop: proportionalVerticalScale(32),
    },
    label: {
        fontSize: proportionalFontScale(14),
    },
    inputWrapper: {
        height: proportionalVerticalScale(48),
    },
    inputText: {
        fontSize: proportionalFontScale(14),
    },
    errorText: {
        fontSize: proportionalFontScale(12),
    },
    actionButton: {
        height: proportionalVerticalScale(44),
        borderRadius: proportionalScale(22),
        marginTop: proportionalVerticalScale(32),
    },
    actionButtonText: {
        fontSize: proportionalFontScale(16),
    },
})

const AccountConfirm = () => {
    const navigation = useNavigation()
    const { t } = useTranslation()
    const toast = useToast()
    const [loading, setLoading] = useState(false)
    const [modalOutcome, setModalOutcome] = useState(null)

    const {
        control,
        getValues,
        setValue,
        trigger,
        watch,
        clearErrors,
        formState: { errors },
    } = useForm({
        defaultValues: { email: '' },
        mode: 'onChange',
    })

    const email = watch('email')

    const goBack = () => {
        if (navigation.canGoBack()) {
            navigation.goBack()
            return
        }
        navigation.navigate('UnableToLogin')
    }

    const handleClearEmail = () => {
        setValue('email', '', { shouldValidate: true })
        clearErrors('email')
    }

    const handleNext = async () => {
        const ok = await trigger('email')
        if (!ok || loading) return

        try {
            setLoading(true)
            Keyboard.dismiss()
            const normalizedEmail = (getValues('email') || '').replace(/\s+/g, '')
            const res = await confirmEmailUnavailableAccount({ email: normalizedEmail })
            const outcome = mapConfirmResponse(res)

            if (outcome === ConfirmOutcome.NO_GA_OR_PASSKEY || outcome === ConfirmOutcome.DISTRIBUTOR) {
                setModalOutcome(outcome)
                return
            }

            navigation.push('EmailUnavailableVerify', {
                email: normalizedEmail,
                method: VerifyMethod.PASSWORD_GA,
            })
        } catch (error) {
            console.error('[ AccountConfirm handleNext ]', error)
            toast.show({
                message: t('login_failed'),
                type: 'error',
            })
        } finally {
            setLoading(false)
        }
    }

    return (
        <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-[--bg-color]">
            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={styles.scrollContent}
                >
                    <View style={styles.safeArea}>
                        <HStack className="items-center justify-between w-full">
                            <Pressable onPress={goBack}>
                                <LoginBack size={proportionalScale(26)} />
                            </Pressable>
                            <AppText
                                className="text-[--color-text]"
                                style={styles.navTitle}
                                fontFamily="medium"
                            >
                                {t('unable_login_email_unavailable_title')}
                            </AppText>
                            <View style={{ width: proportionalScale(26) }} />
                        </HStack>

                        <AppText
                            className="text-[--color-text]"
                            style={styles.title}
                            fontFamily="medium"
                        >
                            {t('unable_login_account_confirm_title')}
                        </AppText>
                        <AppText
                            className="text-[--color-text-weak]"
                            style={styles.subtitle}
                            fontFamily="regular"
                        >
                            {t('unable_login_account_confirm_desc')}
                        </AppText>

                        <View style={styles.formSection}>
                            <Controller
                                control={control}
                                name="email"
                                rules={{
                                    validate: (value) =>
                                        EMAIL_RE.test(value || '') ||
                                        t('switch_account_invalid_email'),
                                }}
                                render={({ field: { onChange, onBlur, value } }) => (
                                    <FormInput
                                        label={t('unable_login_original_email')}
                                        value={value ?? ''}
                                        onBlur={onBlur}
                                        onChangeText={(text) => onChange(text.replace(/\s+/g, ''))}
                                        placeholder={t('unable_login_original_email_placeholder')}
                                        autoCapitalize="none"
                                        keyboardType="email-address"
                                        error={
                                            errors.email?.message
                                                ? String(errors.email.message)
                                                : undefined
                                        }
                                        rightIcon={
                                            email ? (
                                                <Icon
                                                    size={proportionalScale(16)}
                                                    className="text-[--color-icon-subtle]"
                                                    icon="&#xe6b8;"
                                                />
                                            ) : null
                                        }
                                        onPressRightIcon={email ? handleClearEmail : undefined}
                                        labelStyle={styles.label}
                                        inputWrapperStyle={styles.inputWrapper}
                                        inputStyle={styles.inputText}
                                        errorStyle={styles.errorText}
                                    />
                                )}
                            />

                            <AppButton
                                onPress={handleNext}
                                loading={loading}
                                disabled={!EMAIL_RE.test(email || '')}
                                type="contrast"
                                style={styles.actionButton}
                                textStyle={styles.actionButtonText}
                            >
                                {t('unable_login_next')}
                            </AppButton>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>

            <UnableSelfServeModal
                isOpen={!!modalOutcome}
                outcome={modalOutcome}
                onClose={() => setModalOutcome(null)}
                onContactSupport={() => {
                    setModalOutcome(null)
                    showCustomerService()
                }}
            />
        </SafeAreaView>
    )
}

export default AccountConfirm
