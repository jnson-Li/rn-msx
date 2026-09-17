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
import AlignAndroidText from '@/components/AlignAndroidText'
import { HStack } from '@/components/ui'
import { Modal, ModalBackdrop, ModalContent, ModalBody, ModalFooter } from '@/components/ui/modal'
import { useToast } from '@/hooks/useToast.jsx'
import { checkEmailCode, xcardUserV3SendRegisterCode } from '@/api/auth'
import { buildAliyunCaptchaParams } from '@/utils/aliyun-captcha'
import { showCustomerService } from '@/utils/intercom'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/
const DOMAINS = [
    '@gmail.com',
    '@hotmail.com',
    '@yahoo.com',
    '@163.com',
    '@qq.com',
    '@outlook.com',
    '@icloud.com',
]

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
    },
    nav: {
        paddingHorizontal: proportionalScale(20),
        paddingTop: proportionalVerticalScale(16),
        minHeight: proportionalVerticalScale(44),
    },
    navTitle: {
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalVerticalScale(24),
    },
    navSide: {
        width: proportionalScale(26),
    },
    tipBanner: {
        marginTop: proportionalVerticalScale(8),
        borderRadius: proportionalScale(12),
        paddingHorizontal: proportionalScale(12),
        columnGap: proportionalScale(4),
        marginHorizontal: proportionalScale(20),
        paddingVertical: proportionalVerticalScale(12),
    },
    tipText: {
        flex: 1,
        flexShrink: 1,
        fontSize: proportionalFontScale(12),
        lineHeight: 'normal',
    },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: proportionalScale(20),
        paddingBottom: proportionalVerticalScale(24),
    },
    title: {
        marginTop: proportionalVerticalScale(24),
        fontSize: proportionalFontScale(22),
        lineHeight: proportionalVerticalScale(32),
    },
    subtitle: {
        marginTop: proportionalVerticalScale(4),
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalVerticalScale(17),
    },
    formSection: {
        marginTop: proportionalVerticalScale(24),
        gap: proportionalVerticalScale(20),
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
    suggestionList: {
        marginTop: proportionalVerticalScale(8),
        borderRadius: proportionalScale(12),
    },
    suggestionItem: {
        paddingVertical: proportionalVerticalScale(12),
        paddingHorizontal: proportionalScale(12),
    },
    suggestionText: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(20),
    },
    sendCodeButton: {
        borderRadius: proportionalScale(8),
        paddingHorizontal: proportionalScale(8),
        paddingVertical: proportionalVerticalScale(8),
    },
    sendCodeText: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalVerticalScale(16),
    },
    helperRow: {
        marginTop: proportionalVerticalScale(-8),
        // backgroundColor: 'red',
    },
    helperText: {
        fontSize: proportionalFontScale(12),
        lineHeight: 'normal',
    },
    actionButton: {
        marginTop: proportionalVerticalScale(24),
        height: proportionalVerticalScale(44),
        borderRadius: proportionalScale(22),
    },
    actionButtonText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(22),
    },
    modalTitle: {
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalVerticalScale(24),
    },
    tipList: {
        marginTop: proportionalVerticalScale(16),
        gap: proportionalVerticalScale(8),
    },
    tipItem: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(22),
    },
    tipRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
    },
    modalButton: {
        height: proportionalVerticalScale(50),
        alignItems: 'center',
        justifyContent: 'center',
    },
    modalButtonText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(22),
    },
})

const ForgotPasswordVerify = () => {
    const navigation = useNavigation()
    const route = useRoute()
    const { t, i18n } = useTranslation()
    const toast = useToast()
    const aliyunCaptchaRef = useRef(null)
    const timerRef = useRef(null)

    const [loading, setLoading] = useState(false)
    const [codeLoading, setCodeLoading] = useState(false)
    const [countdown, setCountdown] = useState(0)
    const [firstSent, setFirstSent] = useState(false)
    const [showSuggestions, setShowSuggestions] = useState(false)
    const [suggestions, setSuggestions] = useState([])
    const [isFocused, setIsFocused] = useState(false)
    const [codeHelpModal, setCodeHelpModal] = useState(false)

    const {
        control,
        getValues,
        setValue,
        trigger,
        watch,
        clearErrors,
        setError,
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
        const routeEmail = (route?.params?.email || '').replace(/\s+/g, '')
        if (routeEmail) {
            setValue('email', routeEmail, { shouldValidate: true })
        }
    }, [route?.params?.email, setValue])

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
        navigation.reset({
            index: 0,
            routes: [{ name: 'Login' }],
        })
    }

    const handleClearEmail = () => {
        setValue('email', '', { shouldValidate: true })
        clearErrors('email')
        setSuggestions([])
        setShowSuggestions(false)
    }

    const handleEmailChange = (text, onChange) => {
        const normalizedText = (text || '').replace(/\s+/g, '')
        onChange(normalizedText)

        if (!normalizedText) {
            setSuggestions([])
            setShowSuggestions(false)
            clearErrors('email')
            return
        }

        const atIndex = normalizedText.indexOf('@')
        if (atIndex === -1) {
            setSuggestions(DOMAINS.map((domain) => normalizedText + domain))
            setShowSuggestions(normalizedText.length > 0)
            return
        }

        const username = normalizedText.substring(0, atIndex)
        const partialDomain = normalizedText.substring(atIndex)
        const matchedDomains = DOMAINS.filter((domain) =>
            domain.startsWith(partialDomain.toLowerCase()),
        )

        if (matchedDomains.length > 0 && partialDomain.length > 0) {
            setSuggestions(matchedDomains.map((domain) => username + domain))
            setShowSuggestions(true)
        } else {
            setShowSuggestions(false)
        }
    }

    const handleSuggestionPress = async (item) => {
        setValue('email', item, { shouldValidate: true, shouldDirty: true })
        setShowSuggestions(false)
        await trigger('email')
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

            const response = await xcardUserV3SendRegisterCode({
                email: targetEmail,
                code_type: 'change_password',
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
            console.error('[ ForgotPasswordVerify handleSendCode ]', error)
            toast.show({
                message: t('change_email_error_send_failed'),
                type: 'error',
            })
        } finally {
            setCodeLoading(false)
        }
    }

    const handleContinue = async () => {
        if (loading) return
        const ok = await trigger(['email', 'code'])
        if (!ok) return

        try {
            setLoading(true)
            Keyboard.dismiss()
            const values = getValues()
            const targetEmail = (values.email || '').replace(/\s+/g, '')
            const emailCode = (values.code || '').replace(/\s+/g, '')

            const res = await checkEmailCode({
                email: targetEmail,
                email_code: emailCode,
                code_type: 'change_password',
            })

            if (!(res?.extra?.code === 0 && res?.data?.valid)) {
                const errorMessage = res?.extra?.msg || t('login_code_check')
                setError('code', {
                    type: 'manual',
                    message: errorMessage,
                })
                toast.show({
                    message: errorMessage,
                    type: 'error',
                })
                return
            }

            navigation.push('ForgotPasswordReset', {
                email: targetEmail,
                code: emailCode,
            })
        } catch (error) {
            console.error('[ ForgotPasswordVerify handleContinue ]', error)
            toast.show({ message: t('login_failed'), type: 'error' })
        } finally {
            setLoading(false)
        }
    }

    return (
        <SafeAreaView
            edges={['top', 'bottom']}
            className="flex-1 bg-[--bg-color]"
            style={styles.safeArea}
        >
            <HStack className="items-center justify-between w-full" style={styles.nav}>
                <Pressable onPress={goBack}>
                    <LoginBack size={proportionalScale(26)} />
                </Pressable>
                <AppText
                    className="text-[--color-text]"
                    style={styles.navTitle}
                    fontFamily="medium"
                >
                    {t('unable_login_forgot_password_title')}
                </AppText>
                <View style={styles.navSide} />
            </HStack>

            <HStack
                className="items-center bg-[--background-color-bg-tip]"
                style={styles.tipBanner}
            >
                <Icon
                    size={proportionalScale(14)}
                    className="text-[--color-text-perpetual]"
                    icon="&#xe66f;"
                />
                <AppText
                    className="text-[--color-text-perpetual]"
                    style={styles.tipText}
                    fontFamily="regular"
                >
                    {t('forgot_password_withdraw_limit')}
                </AppText>
            </HStack>

            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={styles.scrollContent}
                >
                    <AppText
                        className="text-[--color-text]"
                        style={styles.title}
                        fontFamily="medium"
                    >
                        {t('forgot_password_verify_title')}
                    </AppText>
                    <AppText
                        className="text-[--color-text-weak]"
                        style={styles.subtitle}
                        fontFamily="regular"
                    >
                        {t('forgot_password_verify_desc')}
                    </AppText>

                    <View style={styles.formSection}>
                        <Controller
                            control={control}
                            name="email"
                            rules={{
                                validate: (value) =>
                                    EMAIL_RE.test(value || '') || t('switch_account_invalid_email'),
                            }}
                            render={({ field: { onChange, onBlur, value } }) => (
                                <FormInput
                                    label={t('commonall_enterfield_title_email')}
                                    value={value ?? ''}
                                    onFocus={() => setIsFocused(true)}
                                    onBlur={() => {
                                        setIsFocused(false)
                                        onBlur()
                                    }}
                                    onChangeText={(text) => handleEmailChange(text, onChange)}
                                    placeholder={t('forgot_password_email_placeholder')}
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

                        {isFocused && showSuggestions && suggestions.length > 0 ? (
                            <View
                                className="w-full rounded-xl bg-[--color-background-primary50]"
                                style={styles.suggestionList}
                            >
                                {suggestions.map((item) => (
                                    <Pressable
                                        key={item}
                                        className="w-full"
                                        style={styles.suggestionItem}
                                        onPress={() => handleSuggestionPress(item)}
                                    >
                                        <AppText
                                            className="text-[--color-text]"
                                            style={styles.suggestionText}
                                            fontFamily="regular"
                                            useFontForAllLanguages
                                        >
                                            {item}
                                        </AppText>
                                    </Pressable>
                                ))}
                            </View>
                        ) : null}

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
                                    onChangeText={(text) =>
                                        onChange((text || '').replace(/\D/g, '').slice(0, 6))
                                    }
                                    onBlur={onBlur}
                                    placeholder={t('forgot_password_code_placeholder')}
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
                                                className={`rounded-lg ${
                                                    countdown > 0
                                                        ? 'bg-[--color-text-placeholder]'
                                                        : 'bg-[--color-text-green]'
                                                }`}
                                                style={styles.sendCodeButton}
                                                onPress={handleSendCode}
                                            >
                                                <AppText
                                                    className={`font-medium ${
                                                        countdown > 0
                                                            ? 'text-[--color-text-subtle]'
                                                            : 'text-[#000]'
                                                    }`}
                                                    style={styles.sendCodeText}
                                                    fontFamily="medium"
                                                    useFontForAllLanguages
                                                >
                                                    {countdown > 0
                                                        ? `${t('login_code_time')}${countdown}S`
                                                        : firstSent
                                                          ? t('unable_login_resend_code')
                                                          : t('forgot_password_get_code')}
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

                        <Pressable
                            className="flex-row items-center justify-start"
                            style={styles.helperRow}
                            onPress={() => setCodeHelpModal(true)}
                        >
                            <AlignAndroidText
                                className="text-[--color-text]"
                                style={styles.helperText}
                            >
                                {t('forgot_password_code_not_received')}
                            </AlignAndroidText>
                        </Pressable>
                    </View>

                    <AppButton
                        type="contrast"
                        onPress={handleContinue}
                        loading={loading}
                        style={styles.actionButton}
                        textStyle={styles.actionButtonText}
                    >
                        {t('forgot_password_continue')}
                    </AppButton>
                </ScrollView>
            </KeyboardAvoidingView>

            <Modal isOpen={codeHelpModal} onClose={() => setCodeHelpModal(false)} className="px-5">
                <ModalBackdrop />
                <ModalContent>
                    <ModalBody className="px-6">
                        <AppText
                            className="text-center text-[--color-text]"
                            style={styles.modalTitle}
                            fontFamily="medium"
                        >
                            {t('forgot_password_code_help_title')}
                        </AppText>
                        <View style={styles.tipList}>
                            <AppText
                                className="text-[--color-text]"
                                style={styles.tipItem}
                                fontFamily="regular"
                            >
                                {t('forgot_password_code_help_tip1')}
                            </AppText>
                            <AppText
                                className="text-[--color-text]"
                                style={styles.tipItem}
                                fontFamily="regular"
                            >
                                {t('forgot_password_code_help_tip2')}
                            </AppText>
                            <AppText
                                className="text-[--color-text]"
                                style={styles.tipItem}
                                fontFamily="regular"
                            >
                                {t('forgot_password_code_help_tip3')}
                            </AppText>
                            <View style={styles.tipRow}>
                                <AppText
                                    className="text-[--color-text]"
                                    style={styles.tipItem}
                                    fontFamily="regular"
                                >
                                    {t('forgot_password_code_help_tip4_prefix')}
                                </AppText>
                                <Pressable
                                    onPress={() => {
                                        setCodeHelpModal(false)
                                        showCustomerService()
                                    }}
                                >
                                    <AppText
                                        className="text-[--color-text-green-deep]"
                                        style={styles.tipItem}
                                        fontFamily="regular"
                                    >
                                        {t('unable_login_contact_support')}
                                    </AppText>
                                </Pressable>
                            </View>
                        </View>
                    </ModalBody>
                    <ModalFooter className="border-t border-[--color-border-line] p-0">
                        <Pressable
                            className="w-full"
                            style={styles.modalButton}
                            onPress={() => setCodeHelpModal(false)}
                        >
                            <AppText
                                className="text-center text-[--color-text]"
                                style={styles.modalButtonText}
                                fontFamily="medium"
                            >
                                {t('stonks_got_it')}
                            </AppText>
                        </Pressable>
                    </ModalFooter>
                </ModalContent>
            </Modal>

            <AliyunCaptcha ref={aliyunCaptchaRef} lang={i18n.language || 'en'} timeout={30000} />
        </SafeAreaView>
    )
}

export default ForgotPasswordVerify
