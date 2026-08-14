import React, { useEffect, useMemo, useRef, useState } from 'react'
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
import { useDispatch, useSelector } from 'react-redux'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import * as Clipboard from 'expo-clipboard'

import {
    checkEmailCode,
    changeLoginPasswordAPI,
    resetLoginPasswordAPI,
    xcardUserV3SendRegisterCode,
} from '@/api/auth'
import { setLoginOrRegister } from '@/store/slices/userslices'
import { md5Password } from '@/utils/crypto'
import { recordAccountActivity, ActivityType } from '@/utils/accountActivity'
import { useToast } from '@/hooks/useToast.jsx'
import Icon from '@/components/Icon'
import FormInput from '@/components/FormInput'
import AliyunCaptcha from '@/components/AliyunCaptcha'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import { HStack } from '@/components/ui'
import { Button, ButtonText } from '@/components/ui/button'
import { Modal, ModalBackdrop, ModalContent, ModalBody, ModalFooter } from '@/components/ui/modal'
import AlignAndroidText from '@/components/AlignAndroidText'
import LoginBack from '@/assets/icon/LoginBack'
import translations from './code-info'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'
import { buildAliyunCaptchaParams } from '@/utils/aliyun-captcha'
import { createLocalPasswordVerifier } from '@/utils/passwordVerifier'
import { updateSavedAccountPasswordVerifier } from '@/utils/accountStorage'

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
        paddingHorizontal: proportionalScale(16),
        paddingTop: proportionalVerticalScale(16),
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: proportionalVerticalScale(24),
    },
    title: {
        fontSize: proportionalFontScale(22),
        lineHeight: proportionalVerticalScale(32),
    },
    formSection: {
        width: '100%',
        marginTop: proportionalVerticalScale(24),
    },
    infoCard: {
        width: '100%',
        borderRadius: proportionalScale(12),
        paddingHorizontal: proportionalScale(12),
        paddingVertical: proportionalVerticalScale(12),
    },
    infoText: {
        flex: 1,
        flexShrink: 1,
        minWidth: 0,
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalVerticalScale(18),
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
    inputTopSpacing: {
        marginTop: proportionalVerticalScale(32),
    },
    descriptionText: {
        paddingBottom: proportionalVerticalScale(24),
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(22),
    },
    suggestionList: {
        marginVertical: proportionalVerticalScale(16),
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
    helperRow: {
        marginTop: proportionalVerticalScale(16),
        columnGap: proportionalScale(4),
    },
    helperText: {
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalVerticalScale(18),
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
    pasteText: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalVerticalScale(16),
    },
    rightSlotSmall: {
        minWidth: proportionalScale(20),
    },
    rightSlotMedium: {
        minWidth: proportionalScale(24),
    },
    rightSlotLarge: {
        minWidth: proportionalScale(52),
    },
    actionButton: {
        marginTop: proportionalVerticalScale(32),
        height: proportionalVerticalScale(44),
        borderRadius: proportionalScale(12),
    },
    actionButtonText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(22),
    },
    modalTitle: {
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalVerticalScale(24),
    },
    modalParagraph: {
        marginTop: proportionalVerticalScale(16),
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(22),
    },
    modalButton: {
        height: proportionalVerticalScale(44),
        borderRadius: proportionalScale(8),
        paddingHorizontal: proportionalScale(16),
    },
    modalButtonText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(24),
    },
    helperIcon: {
        marginLeft: proportionalScale(8),
        flexShrink: 0,
    },
})

const VerificationCode = () => {
    const navigation = useNavigation()
    const route = useRoute()
    const dispatch = useDispatch()
    const { t, i18n } = useTranslation()
    const toast = useToast()
    const { userInfo } = useSelector((state) => state.user)

    const type = route?.params?.type === 'change' ? 'change' : 'forget'

    const [step, setStep] = useState(1)
    const [formData, setFormData] = useState({})
    const [loginLoading, setLoginLoading] = useState(false)
    const [codeLoading, setCodeLoading] = useState(false)
    const [countdown, setCountdown] = useState(0)
    const [firstMAC, setFirstMAC] = useState(false)
    const [passwordOldVisible, setPasswordOldVisible] = useState(false)
    const [passwordVisible, setPasswordVisible] = useState(false)
    const [password2Visible, setPassword2Visible] = useState(false)
    const [showSuggestions, setShowSuggestions] = useState(false)
    const [suggestions, setSuggestions] = useState([])
    const [isFocused, setIsFocused] = useState(false)
    const [MACCodeModal, setMACCodeModal] = useState(false)

    const timerRef = useRef(null)
    const aliyunCaptchaRef = useRef(null)
    const currentLang = i18n.language || 'en'
    const t_local = translations[currentLang] || translations.en

    const {
        control,
        clearErrors,
        getValues,
        setError,
        setValue,
        trigger,
        watch,
        formState: { errors },
    } = useForm({
        defaultValues: {
            email: '',
            code: '',
            googlecode: '',
            passwordOld: '',
            password: '',
            password2: '',
        },
        mode: 'onChange',
    })

    const email = watch('email')

    const updateLocalPasswordVerifier = async (targetEmail, password) => {
        let passwordVerifier = null
        try {
            passwordVerifier = await createLocalPasswordVerifier(password)
        } catch (error) {
            console.error('[passwordVerifier] update failed:', error)
        }

        // 密码已在服务端修改成功时，绝不能继续保留旧验证值。
        // 新值生成失败则写入 null，让用户下次通过完整登录重新补齐。
        try {
            await updateSavedAccountPasswordVerifier(targetEmail, passwordVerifier)
        } catch (error) {
            console.error('[passwordVerifier] save updated verifier failed:', error)
        }
    }

    useEffect(() => {
        const routeEmail = (route?.params?.email || '').replace(/\s+/g, '')
        if (type === 'forget' && routeEmail) {
            setValue('email', routeEmail, { shouldValidate: true })
        }
    }, [route?.params?.email, setValue, type])

    const handleFieldChange = (name, text, onChange) => {
        const nextText = typeof text === 'string' ? text : ''

        if (onChange) {
            onChange(nextText)
        } else {
            setValue(name, nextText, {
                shouldValidate: true,
                shouldDirty: true,
            })
        }

        if (!nextText.trim()) {
            clearErrors(name)
        }
    }

    const getFieldError = (name, value) => {
        if (!value?.trim()) return undefined

        const err = errors[name]
        return err?.message ? String(err.message) : undefined
    }

    const startCountdown = () => {
        setCountdown(60)
        if (timerRef.current) {
            clearInterval(timerRef.current)
        }
        timerRef.current = setInterval(() => {
            setCountdown((prev) => {
                if (prev <= 1) {
                    if (timerRef.current) {
                        clearInterval(timerRef.current)
                    }
                    return 0
                }
                return prev - 1
            })
        }, 1000)
    }

    const handleClearEmail = () => {
        handleFieldChange('email', '')
        setSuggestions([])
        setShowSuggestions(false)
    }

    const handleEmailChange = (text, onChange) => {
        const normalizedText = text.replace(/\s+/g, '')
        handleFieldChange('email', normalizedText, onChange)

        if (!normalizedText) {
            setSuggestions([])
            setShowSuggestions(false)
            return
        }

        const atIndex = normalizedText.indexOf('@')
        if (atIndex === -1) {
            setSuggestions(DOMAINS.map((domain) => normalizedText + domain))
            setShowSuggestions(normalizedText.length > 0)
        } else {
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
    }

    const handleSuggestionPress = async (item) => {
        setValue('email', item, { shouldValidate: true, shouldDirty: true })
        setShowSuggestions(false)
        await trigger('email')
    }

    const handlePasteClick = async () => {
        try {
            const clipboardText = await Clipboard.getStringAsync()
            const normalizedText = (clipboardText || '').replace(/\s+/g, '').slice(0, 6)
            setValue('googlecode', normalizedText, {
                shouldValidate: true,
                shouldDirty: true,
            })
            await trigger('googlecode')
        } catch (error) {
            console.error('[ handlePasteClick error ]', error)
        }
    }

    const handleSendCode = async () => {
        if (codeLoading) return

        if (type === 'forget') {
            const ok = await trigger('email')
            if (!ok) return
        }

        try {
            Keyboard.dismiss()
            setCodeLoading(true)

            const targetEmail =
                type === 'forget'
                    ? (getValues('email') || route?.params?.email || '').replace(/\s+/g, '')
                    : userInfo?.email || ''

            if (!targetEmail) {
                toast.show({
                    message: t_local.stonks_valid_email,
                    type: 'error',
                })
                return
            }

            const captchaResult = await aliyunCaptchaRef.current?.verify()
            if (!captchaResult?.captchaVerifyParam) return

            const response = await xcardUserV3SendRegisterCode({
                email: targetEmail,
                code_type: 'change_password',
                captcha_verify_param: buildAliyunCaptchaParams(captchaResult),
            })

            if (response.extra.code === 0) {
                toast.show({
                    message: t('bind_email_success_sent'),
                    type: 'success',
                })
                setFirstMAC(true)
                startCountdown()
                return
            }

            toast.show({
                message: response.extra.msg || t('change_email_error_send_failed'),
                type: 'error',
            })
        } catch (error) {
            console.error('[ handleSendCode error ]', error)
            toast.show({
                message: t('change_email_error_send_failed'),
                type: 'error',
            })
        } finally {
            setCodeLoading(false)
        }
    }

    const titleText = useMemo(() => {
        if (step === 1) {
            return type === 'change'
                ? t_local.security_change_login_pwd
                : t_local.security_verification
        }
        return type === 'change' ? t_local.security_verification : t_local.security_change_login_pwd
    }, [step, t_local, type])

    const bannerText = useMemo(() => {
        if (type === 'change') {
            return step !== 1 ? null : t_local.security_withdraw_limit_after_reset
        } else {
            return t_local.security_withdraw_limit_after_reset
        }
    }, [step, t_local, type])

    const actionText = step === 1 ? t_local.stonks_continue : t_local.stonks_submit

    const goBackToLogin = () => {
        dispatch(setLoginOrRegister('login'))
        navigation.reset({
            index: 0,
            routes: [{ name: 'Login' }],
        })
    }

    const stepBack = () => {
        if (step > 1) {
            setStep(step - 1)
            return
        }

        if (navigation.canGoBack()) {
            navigation.goBack()
            return
        }

        goBackToLogin()
    }

    const handleFinalSubmit = async () => {
        if (loginLoading) return

        try {
            setLoginLoading(true)
            Keyboard.dismiss()

            const currentValues = getValues()
            const normalizedValues = {
                ...currentValues,
                email: (currentValues.email || '').replace(/\s+/g, ''),
                code: (currentValues.code || '').replace(/\s+/g, ''),
                googlecode: (currentValues.googlecode || '').replace(/\s+/g, ''),
            }
            const allData = { ...formData, ...normalizedValues }

            if (step === 1) {
                if (type === 'forget') {
                    const res = await checkEmailCode({
                        email: allData.email,
                        email_code: allData.code,
                        code_type: 'change_password',
                    })

                    if (!(res?.extra?.code === 0 && res?.data?.valid)) {
                        const errorMessage = res?.extra?.msg || t_local.login_code_check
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
                }

                setFormData(allData)
                setStep(2)
                return
            }

            if (type === 'change') {
                recordAccountActivity(ActivityType.CHANGE_PASSWORD)
                const encryptedPwdOld = await md5Password(allData.passwordOld || '')
                const encryptedPwdNew = await md5Password(allData.password || '')
                const encryptedPwdNew2 = await md5Password(allData.password2 || '')
                const res = await changeLoginPasswordAPI({
                    email: userInfo?.email,
                    old_pwd: encryptedPwdOld,
                    new_pwd: encryptedPwdNew,
                    confirm_pwd: encryptedPwdNew2,
                    email_code: allData.code,
                    two_fa_code: allData.googlecode || '',
                })

                if (res.extra.code === 0) {
                    await updateLocalPasswordVerifier(userInfo?.email, allData.password || '')
                    toast.show({
                        message: t_local.security_change_login_pwd_success,
                        type: 'success',
                    })

                    if (navigation.canGoBack()) {
                        navigation.goBack()
                    } else {
                        goBackToLogin()
                    }
                } else {
                    toast.show({
                        message: res.extra.msg || t_local.security_change_login_pwd,
                        type: 'error',
                    })
                }
            } else {
                const encryptedPwdNew = await md5Password(allData.password || '')
                const encryptedPwdNew2 = await md5Password(allData.password2 || '')
                const res = await resetLoginPasswordAPI({
                    email: allData.email,
                    new_pwd: encryptedPwdNew,
                    confirm_pwd: encryptedPwdNew2,
                    email_code: allData.code,
                })

                if (res.extra.code === 0) {
                    await updateLocalPasswordVerifier(allData.email, allData.password || '')
                    dispatch(setLoginOrRegister('login'))
                    toast.show({
                        message: t_local.security_reset_login_pwd_success,
                        type: 'success',
                    })

                    if (navigation.canGoBack()) {
                        navigation.goBack()
                    } else {
                        goBackToLogin()
                    }
                } else {
                    toast.show({
                        message: res.extra.msg || t_local.security_reset_login_pwd,
                        type: 'error',
                    })
                }
            }
        } catch (error) {
            console.error('[ handleFinalSubmit error ]', error)
        } finally {
            setLoginLoading(false)
        }
    }

    const handleMainButtonPress = async () => {
        const fields =
            type === 'change'
                ? step === 1
                    ? ['passwordOld', 'password', 'password2']
                    : userInfo?.two_fa_enabled
                      ? ['code', 'googlecode']
                      : ['code']
                : step === 1
                  ? ['email', 'code']
                  : ['password', 'password2']

        const ok = await trigger(fields)
        if (!ok) return

        await handleFinalSubmit()
    }

    const maskEmail = (targetEmail) => {
        if (typeof targetEmail !== 'string') return ''

        const [name, domain] = targetEmail.split('@')
        if (!name || !domain) return targetEmail

        if (name.length <= 4) {
            return `${'*'.repeat(name.length)}@${domain}`
        }

        return `${name.slice(0, name.length - 4)}****@${domain}`
    }

    useEffect(() => {
        return () => {
            if (timerRef.current) {
                clearInterval(timerRef.current)
            }
        }
    }, [])

    const renderForgetStepOne = () => (
        <View className="pt-6">
            <Controller
                control={control}
                name="email"
                rules={{
                    validate: (value) => {
                        const num =
                            /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value || '') &&
                            (value || '').split('@')[0].length

                        return num || t_local.stonks_valid_email
                    },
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
                        placeholder={t_local.stonks_input_email}
                        autoCapitalize="none"
                        keyboardType="email-address"
                        error={getFieldError('email', value)}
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
                        rightSlotStyle={styles.rightSlotSmall}
                    />
                )}
            />

            {isFocused && showSuggestions && suggestions.length > 0 && (
                <View
                    className="my-4 w-full rounded-xl bg-[--color-background-primary50]"
                    style={styles.suggestionList}
                >
                    {suggestions.map((item) => (
                        <Pressable
                            key={item}
                            className="w-full p-3"
                            style={styles.suggestionItem}
                            onPress={() => handleSuggestionPress(item)}
                        >
                            <AppText
                                className="text-[14px] text-[--color-text]"
                                style={styles.suggestionText}
                                fontFamily="regular"
                                useFontForAllLanguages
                            >
                                {item}
                            </AppText>
                        </Pressable>
                    ))}
                </View>
            )}
            <View className="mt-6">
                <Controller
                    control={control}
                    name="code"
                    rules={{
                        validate: (value) => {
                            const num = /^\d{6}$/.test(value || '')
                            return num || t_local.login_code_check
                        },
                    }}
                    render={({ field: { onChange, onBlur, value } }) => (
                        <FormInput
                            label={t_local.security_email_code}
                            value={value ?? ''}
                            onChangeText={(text) =>
                                handleFieldChange(
                                    'code',
                                    text.replace(/\D/g, '').slice(0, 6),
                                    onChange,
                                )
                            }
                            onBlur={onBlur}
                            placeholder={t_local.stonks_input_captcha}
                            keyboardType="number-pad"
                            maxLength={6}
                            error={getFieldError('code', value)}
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
                                            handleSendCode()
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
                                                ? `${t_local.login_code_time}${countdown}S`
                                                : !firstMAC
                                                  ? t_local.login_send_code
                                                  : t_local.login_resend_code}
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
            </View>

            <Pressable
                className="flex-row items-center justify-start gap-1 mt-4"
                style={styles.helperRow}
                onPress={() => setMACCodeModal(true)}
            >
                <Icon
                    size={proportionalScale(14)}
                    className="text-[--color-text-green-deep]"
                    icon="&#xe6b9;"
                />
                <AlignAndroidText
                    className="text-[13px] font-medium text-[--color-text-green-deep]"
                    style={styles.helperText}
                >
                    {t_local.stonks_code_not_received}
                </AlignAndroidText>
            </Pressable>
        </View>
    )

    const renderForgetStepTwo = () => (
        <View className="pt-6">
            <Controller
                control={control}
                name="password"
                rules={{
                    validate: (value) => {
                        const num =
                            /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d!@#$%^&*()_\-+=<>?{}[\]~]{8,16}$/.test(
                                value || '',
                            )
                        return num || t_local.login_password_rule
                    },
                }}
                render={({ field: { onChange, onBlur, value } }) => (
                    <FormInput
                        label={t_local.security_new_password}
                        value={value ?? ''}
                        onChangeText={(text) => handleFieldChange('password', text, onChange)}
                        onBlur={onBlur}
                        placeholder={t_local.stonks_input_password}
                        secureTextEntry={!passwordVisible}
                        autoCapitalize="none"
                        error={getFieldError('password', value)}
                        rightIcon={
                            !passwordVisible ? (
                                <Icon
                                    size={proportionalScale(16)}
                                    className="text-[--color-icon-subtle]"
                                    icon="&#xe6b6;"
                                />
                            ) : (
                                <Icon
                                    size={proportionalScale(16)}
                                    className="text-[--color-icon-subtle]"
                                    icon="&#xe6b7;"
                                />
                            )
                        }
                        onPressRightIcon={() => setPasswordVisible(!passwordVisible)}
                        labelStyle={styles.label}
                        inputWrapperStyle={styles.inputWrapper}
                        inputStyle={styles.inputText}
                        errorStyle={styles.errorText}
                        rightSlotStyle={styles.rightSlotMedium}
                    />
                )}
            />

            <Controller
                control={control}
                name="password2"
                rules={{
                    validate: (value) => {
                        if (!value) return t_local.stonks_confirm_password
                        return value === getValues('password') || t_local.stonks_password_mismatch
                    },
                }}
                render={({ field: { onChange, onBlur, value } }) => (
                    <FormInput
                        label={t_local.security_confirm_new_password}
                        value={value ?? ''}
                        onChangeText={(text) => handleFieldChange('password2', text, onChange)}
                        onBlur={onBlur}
                        placeholder={t_local.stonks_confirm_password}
                        secureTextEntry={!password2Visible}
                        autoCapitalize="none"
                        error={getFieldError('password2', value)}
                        rightIcon={
                            !password2Visible ? (
                                <Icon
                                    size={proportionalScale(16)}
                                    className="text-[--color-icon-subtle]"
                                    icon="&#xe6b6;"
                                />
                            ) : (
                                <Icon
                                    size={proportionalScale(16)}
                                    className="text-[--color-icon-subtle]"
                                    icon="&#xe6b7;"
                                />
                            )
                        }
                        onPressRightIcon={() => setPassword2Visible(!password2Visible)}
                        containerStyle={styles.inputTopSpacing}
                        labelStyle={styles.label}
                        inputWrapperStyle={styles.inputWrapper}
                        inputStyle={styles.inputText}
                        errorStyle={styles.errorText}
                        rightSlotStyle={styles.rightSlotMedium}
                    />
                )}
            />
        </View>
    )

    const renderChangeStepOne = () => (
        <>
            <Controller
                control={control}
                name="passwordOld"
                rules={{
                    validate: (value) => {
                        const num =
                            /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d!@#$%^&*()_\-+=<>?{}[\]~]{8,16}$/.test(
                                value || '',
                            )
                        return num || t_local.security_input_old_password
                    },
                }}
                render={({ field: { onChange, onBlur, value } }) => (
                    <FormInput
                        label={t_local.security_input_old_password}
                        value={value ?? ''}
                        onChangeText={(text) => handleFieldChange('passwordOld', text, onChange)}
                        onBlur={onBlur}
                        placeholder={t_local.security_input_old_password}
                        secureTextEntry={!passwordOldVisible}
                        autoCapitalize="none"
                        error={getFieldError('passwordOld', value)}
                        rightIcon={
                            !passwordOldVisible ? (
                                <Icon
                                    size={proportionalScale(16)}
                                    className="text-[--color-icon-subtle]"
                                    icon="&#xe6b6;"
                                />
                            ) : (
                                <Icon
                                    size={proportionalScale(16)}
                                    className="text-[--color-icon-subtle]"
                                    icon="&#xe6b7;"
                                />
                            )
                        }
                        onPressRightIcon={() => setPasswordOldVisible(!passwordOldVisible)}
                        containerStyle={styles.inputTopSpacing}
                        labelStyle={styles.label}
                        inputWrapperStyle={styles.inputWrapper}
                        inputStyle={styles.inputText}
                        errorStyle={styles.errorText}
                        rightSlotStyle={styles.rightSlotMedium}
                    />
                )}
            />

            <Controller
                control={control}
                name="password"
                rules={{
                    validate: (value) => {
                        const num =
                            /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d!@#$%^&*()_\-+=<>?{}[\]~]{8,16}$/.test(
                                value || '',
                            )
                        return num || t_local.login_password_rule
                    },
                }}
                render={({ field: { onChange, onBlur, value } }) => (
                    <FormInput
                        label={t_local.security_new_password}
                        value={value ?? ''}
                        onChangeText={(text) => handleFieldChange('password', text, onChange)}
                        onBlur={onBlur}
                        placeholder={t_local.stonks_input_password}
                        secureTextEntry={!passwordVisible}
                        autoCapitalize="none"
                        error={getFieldError('password', value)}
                        rightIcon={
                            !passwordVisible ? (
                                <Icon
                                    size={proportionalScale(16)}
                                    className="text-[--color-icon-subtle]"
                                    icon="&#xe6b6;"
                                />
                            ) : (
                                <Icon
                                    size={proportionalScale(16)}
                                    className="text-[--color-icon-subtle]"
                                    icon="&#xe6b7;"
                                />
                            )
                        }
                        onPressRightIcon={() => setPasswordVisible(!passwordVisible)}
                        containerStyle={styles.inputTopSpacing}
                        labelStyle={styles.label}
                        inputWrapperStyle={styles.inputWrapper}
                        inputStyle={styles.inputText}
                        errorStyle={styles.errorText}
                        rightSlotStyle={styles.rightSlotMedium}
                    />
                )}
            />

            <Controller
                control={control}
                name="password2"
                rules={{
                    validate: (value) => {
                        if (!value) return t_local.stonks_confirm_password
                        return value === getValues('password') || t_local.stonks_password_mismatch
                    },
                }}
                render={({ field: { onChange, onBlur, value } }) => (
                    <FormInput
                        label={t_local.security_confirm_new_password}
                        value={value ?? ''}
                        onChangeText={(text) => handleFieldChange('password2', text, onChange)}
                        onBlur={onBlur}
                        placeholder={t_local.stonks_confirm_password}
                        secureTextEntry={!password2Visible}
                        autoCapitalize="none"
                        error={getFieldError('password2', value)}
                        rightIcon={
                            !password2Visible ? (
                                <Icon
                                    size={proportionalScale(16)}
                                    className="text-[--color-icon-subtle]"
                                    icon="&#xe6b6;"
                                />
                            ) : (
                                <Icon
                                    size={proportionalScale(16)}
                                    className="text-[--color-icon-subtle]"
                                    icon="&#xe6b7;"
                                />
                            )
                        }
                        onPressRightIcon={() => setPassword2Visible(!password2Visible)}
                        containerStyle={styles.inputTopSpacing}
                        labelStyle={styles.label}
                        inputWrapperStyle={styles.inputWrapper}
                        inputStyle={styles.inputText}
                        errorStyle={styles.errorText}
                        rightSlotStyle={styles.rightSlotMedium}
                    />
                )}
            />
        </>
    )

    const renderChangeStepTwo = () => (
        <>
            <AppText
                className="pb-6 text-[14px] text-[--color-text-weak]"
                style={styles.descriptionText}
                fontFamily="regular"
            >
                {t_local.stonks_input_email_2} {maskEmail(userInfo?.email || '')}{' '}
                {t_local.stonks_received_verification_code}
            </AppText>

            <Controller
                control={control}
                name="code"
                rules={{
                    validate: (value) => {
                        const num = /^\d{6}$/.test(value || '')
                        return num || t_local.login_code_check
                    },
                }}
                render={({ field: { onChange, onBlur, value } }) => (
                    <FormInput
                        label={t_local.security_email_code}
                        value={value ?? ''}
                        onChangeText={(text) =>
                            handleFieldChange('code', text.replace(/\D/g, '').slice(0, 6), onChange)
                        }
                        onBlur={onBlur}
                        placeholder={t_local.stonks_input_captcha}
                        keyboardType="number-pad"
                        maxLength={6}
                        error={getFieldError('code', value)}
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
                                        handleSendCode()
                                    }}
                                >
                                    <AppText
                                        className={`text-[12px] font-medium ${
                                            countdown > 0
                                                ? 'text-[--color-text-subtle]'
                                                : 'text-[#000]'
                                        }`}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                        style={styles.sendCodeText}
                                    >
                                        {countdown > 0
                                            ? `${t_local.login_code_time}${countdown}S`
                                            : !firstMAC
                                              ? t_local.login_send_code
                                              : t_local.login_resend_code}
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

            {userInfo?.two_fa_enabled ? (
                <Controller
                    control={control}
                    name="googlecode"
                    rules={{
                        validate: (value) => {
                            const num = /^\d{6}$/.test(value || '')
                            return num || t_local.stonks_valid_captcha_6digits
                        },
                    }}
                    render={({ field: { onChange, onBlur, value } }) => (
                        <FormInput
                            label={t_local.security_google_code}
                            value={value ?? ''}
                            onChangeText={(text) =>
                                handleFieldChange(
                                    'googlecode',
                                    text.replace(/\D/g, '').slice(0, 6),
                                    onChange,
                                )
                            }
                            onBlur={onBlur}
                            placeholder={t_local.stonks_input_captcha}
                            keyboardType="number-pad"
                            maxLength={6}
                            error={getFieldError('googlecode', value)}
                            rightIcon={
                                <Pressable onPress={handlePasteClick}>
                                    <AlignAndroidText
                                        className="text-[12px] font-medium text-[--color-text-green-deep]"
                                        style={styles.pasteText}
                                    >
                                        {t_local.security_paste}
                                    </AlignAndroidText>
                                </Pressable>
                            }
                            containerStyle={styles.inputTopSpacing}
                            labelStyle={styles.label}
                            inputWrapperStyle={styles.inputWrapper}
                            inputStyle={styles.inputText}
                            errorStyle={styles.errorText}
                            rightSlotStyle={styles.rightSlotLarge}
                        />
                    )}
                />
            ) : null}

            <Pressable
                className="flex-row items-center justify-start gap-1 mt-4"
                style={styles.helperRow}
                onPress={() => setMACCodeModal(true)}
            >
                <Icon
                    size={proportionalScale(14)}
                    className="text-[--color-text-green-deep]"
                    icon="&#xe6b9;"
                />
                <AlignAndroidText
                    className="text-[--color-text-green-deep]"
                    style={styles.helperText}
                >
                    {t_local.stonks_code_not_received}
                </AlignAndroidText>
            </Pressable>
        </>
    )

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
                            <Pressable onPress={stepBack}>
                                <LoginBack size={proportionalScale(26)} />
                            </Pressable>
                            <AppText
                                className=" text-[20px] font-medium text-[--color-text]"
                                style={styles.title}
                                fontFamily="medium"
                            >
                                {titleText}
                            </AppText>
                            <View style={styles.rightSlotSmall} />
                        </HStack>

                        <View className="flex-1">
                            <View className="w-full" style={styles.formSection}>
                                {bannerText ? (
                                    <View
                                        className="flex-row gap-3 items-center border border-[--color-border-line] bg-[--color-border-header]"
                                        style={styles.infoCard}
                                    >
                                        <Icon
                                            size={proportionalScale(14)}
                                            className="text-[--color-text]"
                                            style={styles.helperIcon}
                                            icon="&#xe6b9;"
                                        />
                                        <AppText
                                            className="text-[13px] font-medium text-[--color-text]"
                                            style={styles.infoText}
                                            fontFamily="medium"
                                        >
                                            {bannerText}
                                        </AppText>
                                    </View>
                                ) : null}

                                {type === 'forget' && step === 1 ? renderForgetStepOne() : null}
                                {type === 'forget' && step === 2 ? renderForgetStepTwo() : null}
                                {type === 'change' && step === 1 ? renderChangeStepOne() : null}
                                {type === 'change' && step === 2 ? renderChangeStepTwo() : null}

                                <AppButton
                                    className="mt-8"
                                    onPress={handleMainButtonPress}
                                    loading={loginLoading}
                                    type="primary"
                                    style={styles.actionButton}
                                    textStyle={styles.actionButtonText}
                                >
                                    {actionText}
                                </AppButton>
                            </View>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>

            <Modal
                isOpen={MACCodeModal}
                onClose={() => {
                    setMACCodeModal(false)
                }}
                size="md"
            >
                <ModalBackdrop />
                <ModalContent>
                    <ModalBody className="px-6">
                        <AppText
                            className="text-[--color-text] text-center text-[18px] font-medium"
                            style={styles.modalTitle}
                            fontFamily="medium"
                        >
                            {t('login_not_code_title')}
                        </AppText>
                        <AppText
                            className="text-[--color-text] mt-4"
                            style={styles.modalParagraph}
                            fontFamily="regular"
                        >
                            {t('login_not_code_title2')}
                        </AppText>
                        <AppText
                            className="text-[--color-text] mt-4"
                            style={styles.modalParagraph}
                            fontFamily="regular"
                        >
                            {t('login_not_code_tip1')}
                        </AppText>
                        <AppText
                            className="text-[--color-text] mt-4"
                            style={styles.modalParagraph}
                            fontFamily="regular"
                        >
                            {t('login_not_code_tip2')}
                        </AppText>
                        <AppText
                            className="text-[--color-text] mt-4"
                            style={styles.modalParagraph}
                            fontFamily="regular"
                        >
                            {t('login_not_code_tip3')}
                        </AppText>
                        <AppText
                            className="text-[--color-text] mt-4"
                            style={styles.modalParagraph}
                            fontFamily="regular"
                        >
                            {t('login_not_code_tip4')}
                        </AppText>
                    </ModalBody>
                    <ModalFooter className="flex-row items-center justify-center h-14 border-t border-[--color-border-line]">
                        <Button
                            className="items-center justify-center w-full h-12 rounded-lg"
                            style={styles.modalButton}
                            onPress={() => {
                                setMACCodeModal(false)
                            }}
                        >
                            <ButtonText
                                className="text-[--color-text]"
                                style={styles.modalButtonText}
                            >
                                {t('ok_component_okline_common_confirm')}
                            </ButtonText>
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
            <AliyunCaptcha ref={aliyunCaptchaRef} lang={currentLang} timeout={30000} />
        </SafeAreaView>
    )
}

export default VerificationCode
