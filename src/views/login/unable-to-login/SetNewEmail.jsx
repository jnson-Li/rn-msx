import React, { useEffect, useRef, useState } from 'react'
import {
    View,
    Pressable,
    ActivityIndicator,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Controller, useForm } from 'react-hook-form'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import FormInput from '@/components/FormInput'
import Icon from '@/components/Icon'
import LoginBack from '@/assets/icon/LoginBack'
import AliyunCaptcha from '@/components/AliyunCaptcha'
import { HStack } from '@/components/ui'
import { useToast } from '@/hooks/useToast.jsx'
import { xcardUserV3SendRegisterCode, checkEmailCode } from '@/api/auth'
import { rebindEmailAfterRecovery } from '@/api/email-unavailable'
import { buildAliyunCaptchaParams } from '@/utils/aliyun-captcha'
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
    title: {
        fontSize: proportionalFontScale(22),
        lineHeight: proportionalVerticalScale(32),
        marginTop: proportionalVerticalScale(24),
    },
    formSection: {
        marginTop: proportionalVerticalScale(32),
        gap: proportionalVerticalScale(20),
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
    sendCodeButton: {
        minWidth: proportionalScale(80),
        alignItems: 'center',
    },
    sendCodeText: {
        fontSize: proportionalFontScale(12),
    },
    actionButton: {
        height: proportionalVerticalScale(44),
        borderRadius: proportionalScale(22),
        marginTop: proportionalVerticalScale(12),
    },
    actionButtonText: {
        fontSize: proportionalFontScale(16),
    },
})

const SetNewEmail = () => {
    const navigation = useNavigation()
    const route = useRoute()
    const { t, i18n } = useTranslation()
    const toast = useToast()
    const aliyunCaptchaRef = useRef(null)
    const timerRef = useRef(null)

    const oldEmail = (route?.params?.email || '').replace(/\s+/g, '')
    const verifyTicket = route?.params?.verifyTicket

    const [loading, setLoading] = useState(false)
    const [codeLoading, setCodeLoading] = useState(false)
    const [countdown, setCountdown] = useState(0)
    const [firstSent, setFirstSent] = useState(false)

    const currentLang = i18n.language || 'en'

    const {
        control,
        getValues,
        setValue,
        trigger,
        watch,
        clearErrors,
        formState: { errors },
    } = useForm({
        defaultValues: {
            email: '',
            code: '',
        },
        mode: 'onChange',
    })

    const email = watch('email')

    useEffect(() => {
        return () => {
            if (timerRef.current) clearInterval(timerRef.current)
        }
    }, [])

    const startCountdown = () => {
        setCountdown(60)
        if (timerRef.current) clearInterval(timerRef.current)
        timerRef.current = setInterval(() => {
            setCountdown((prev) => {
                if (prev <= 1) {
                    if (timerRef.current) clearInterval(timerRef.current)
                    return 0
                }
                return prev - 1
            })
        }, 1000)
    }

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

    const handleSendCode = async () => {
        if (codeLoading || countdown > 0) return
        const ok = await trigger('email')
        if (!ok) return

        try {
            setCodeLoading(true)
            Keyboard.dismiss()
            const targetEmail = (getValues('email') || '').replace(/\s+/g, '')

            const captchaResult = await aliyunCaptchaRef.current?.verify()
            if (!captchaResult?.captchaVerifyParam) return

            // TODO(api): recovery rebind may use a dedicated code_type
            const response = await xcardUserV3SendRegisterCode({
                email: targetEmail,
                code_type: 'change_new',
                captcha_verify_param: buildAliyunCaptchaParams(captchaResult),
            })

            if (response?.extra?.code === 0) {
                toast.show({
                    message: t('bind_email_success_sent'),
                    type: 'success',
                })
                setFirstSent(true)
                startCountdown()
                return
            }

            toast.show({
                message: response?.extra?.msg || t('change_email_error_send_failed'),
                type: 'error',
            })
        } catch (error) {
            console.error('[ SetNewEmail handleSendCode ]', error)
            toast.show({
                message: t('change_email_error_send_failed'),
                type: 'error',
            })
        } finally {
            setCodeLoading(false)
        }
    }

    const handleSubmit = async () => {
        if (loading) return
        const ok = await trigger(['email', 'code'])
        if (!ok) return

        try {
            setLoading(true)
            Keyboard.dismiss()
            const values = getValues()
            const newEmail = (values.email || '').replace(/\s+/g, '')
            const emailCode = (values.code || '').replace(/\s+/g, '')

            const checkRes = await checkEmailCode({
                email: newEmail,
                email_code: emailCode,
                code_type: 'change_new',
            })

            if (!(checkRes?.extra?.code === 0 && checkRes?.data?.valid)) {
                toast.show({
                    message: checkRes?.extra?.msg || t('login_code_check'),
                    type: 'error',
                })
                return
            }

            const res = await rebindEmailAfterRecovery({
                old_email: oldEmail,
                new_email: newEmail,
                email_code: emailCode,
                verify_ticket: verifyTicket,
            })

            if (res?.extra?.code !== 0) {
                toast.show({
                    message: res?.extra?.msg || t('login_failed'),
                    type: 'error',
                })
                return
            }

            navigation.reset({
                index: 1,
                routes: [
                    { name: 'Login' },
                    {
                        name: 'EmailUnavailableSuccess',
                        params: { email: newEmail },
                    },
                ],
            })
        } catch (error) {
            console.error('[ SetNewEmail handleSubmit ]', error)
            toast.show({ message: t('login_failed'), type: 'error' })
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
                        <HStack className="items-center w-full">
                            <Pressable onPress={goBack}>
                                <LoginBack size={proportionalScale(26)} />
                            </Pressable>
                        </HStack>

                        <AppText
                            className="text-[--color-text]"
                            style={styles.title}
                            fontFamily="medium"
                        >
                            {t('unable_login_set_new_email_title')}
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
                                        label={t('commonall_enterfield_title_email')}
                                        value={value ?? ''}
                                        onBlur={onBlur}
                                        onChangeText={(text) => onChange(text.replace(/\s+/g, ''))}
                                        placeholder={t('switch_account_enter_email')}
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

                            <Controller
                                control={control}
                                name="code"
                                rules={{
                                    validate: (value) =>
                                        /^\d{6}$/.test(value || '') || t('login_code_check'),
                                }}
                                render={({ field: { onChange, onBlur, value } }) => (
                                    <FormInput
                                        label={t('unable_login_email_code')}
                                        value={value ?? ''}
                                        onBlur={onBlur}
                                        onChangeText={(text) =>
                                            onChange(text.replace(/\D/g, '').slice(0, 6))
                                        }
                                        placeholder={t('unable_login_enter_ga_code')}
                                        keyboardType="number-pad"
                                        maxLength={6}
                                        error={
                                            errors.code?.message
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
                                                    onPress={handleSendCode}
                                                >
                                                    <AppText
                                                        className={`text-[12px] font-medium ${
                                                            countdown > 0
                                                                ? 'text-[--color-text-subtle]'
                                                                : 'text-[#000]'
                                                        }`}
                                                        style={styles.sendCodeText}
                                                        fontFamily="medium"
                                                    >
                                                        {countdown > 0
                                                            ? `${countdown}S`
                                                            : !firstSent
                                                              ? t('unable_login_send_code')
                                                              : t('unable_login_resend_code')}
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

                            <AppButton
                                onPress={handleSubmit}
                                loading={loading}
                                type="primary"
                                style={styles.actionButton}
                                textStyle={styles.actionButtonText}
                            >
                                {t('unable_login_confirm')}
                            </AppButton>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
            <AliyunCaptcha ref={aliyunCaptchaRef} lang={currentLang} timeout={30000} />
        </SafeAreaView>
    )
}

export default SetNewEmail
