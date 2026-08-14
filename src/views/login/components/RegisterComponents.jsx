import React, { useState, useEffect, useRef, useMemo } from 'react'
import { View, Pressable, ActivityIndicator, Keyboard, StyleSheet } from 'react-native'
import { useForm, Controller } from 'react-hook-form'
import { useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { useNavigation } from '@react-navigation/native'
import AsyncStorage from '@react-native-async-storage/async-storage'
// 业务 API
import {
    sendEmailCode,
    checkEmailCode,
    xcardUserRegisterV2,
    getUserType,
    xcardUserV3SendRegisterCode,
} from '@/api/auth'
import { setIsLoggedIn, setLoginOrRegister, setToken, setUserType } from '@/store/slices/userslices'

import { md5Password } from '@/utils/crypto'
import translations from './code-info'

import Icon from '@/components/Icon'
import FormInput from '@/components/FormInput'
import AliyunCaptcha from '@/components/AliyunCaptcha'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import BottomCard from '@/components/BottomCard'
import { HStack, VStack } from '@/components/ui'
import AlignAndroidText from '@/components/AlignAndroidText'
import LoginBack from '@/assets/icon/LoginBack'
import { CloseIcon, DownArrow } from '@/assets/icon'
import ChooseIcon from '@/assets/icon/trade/ChooseIcon'
import { useToast } from '@/hooks/useToast.jsx'
import useReplayPendingAction from '@/hooks/useReplayPendingAction'
import useRefreshUserProfile from '@/hooks/useRefreshUserProfile'
import { recordAccountActivity, ActivityType } from '@/utils/accountActivity'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'
import { buildAliyunCaptchaParams } from '@/utils/aliyun-captcha'
import { saveAuthenticatedAccount } from '@/utils/accountStorage'
import { createLocalPasswordVerifier } from '@/utils/passwordVerifier'
import { resetAppSession } from '@/store'
import { syncToken } from '@/views/webview/sync'
import { clearServiceToken } from '@/utils/intercom'

const BIND_TYPE = {
    XCARD: 'xcard',
    INVITE: 'invite',
}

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
    switchText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(22),
    },
    title: {
        marginTop: proportionalVerticalScale(10),

        fontSize: proportionalFontScale(24),
        lineHeight: proportionalVerticalScale(32),
    },
    formSection: {
        // marginTop: proportionalVerticalScale(24),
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
    suggestionList: {
        marginVertical: proportionalVerticalScale(8),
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
    sectionLabelRow: {
        marginTop: proportionalVerticalScale(24),
        marginBottom: proportionalVerticalScale(8),
        gap: proportionalScale(4),
    },
    sectionLabel: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(20),
    },
    bindTypeSelectorRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    bindTypeSelector: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(4),
    },
    bindTypeText: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(20),
    },
    bindTypeDivider: {
        width: proportionalScale(1),
        height: proportionalVerticalScale(16),
        marginHorizontal: proportionalScale(8),
    },
    bindTypeSheetOption: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: proportionalVerticalScale(12),
        minHeight: proportionalVerticalScale(46),
    },
    bindTypeSheetOptionText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(22),
    },
    descriptionText: {
        // paddingBottom: proportionalVerticalScale(32),
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(22),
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
        marginTop: proportionalVerticalScale(16),
    },
    helperText: {
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalVerticalScale(18),
    },
    passwordTipList: {
        marginBottom: proportionalVerticalScale(24),
    },
    passwordTipText: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(22),
    },
    actionButton: {
        marginTop: proportionalVerticalScale(40),
        height: proportionalVerticalScale(44),
        borderRadius: proportionalScale(999),
    },
    actionButtonText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(22),
    },
    rightSlotSmall: {
        minWidth: proportionalScale(20),
    },
    tipSheetContent: {
        gap: proportionalVerticalScale(24),
        paddingBottom: proportionalVerticalScale(8),
    },
    tipSheetTitle: {
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalVerticalScale(22),
        textAlign: 'center',
        width: '100%',
    },
    tipSheetBody: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(20),
    },
})

const RegisterComponents = ({ accountFlow, setMACCodeModal }) => {
    const navigation = useNavigation()
    const dispatch = useDispatch()
    const { t, i18n } = useTranslation()
    const toast = useToast()

    // 状态管理
    const [step, setStep] = useState(1)
    const [formData, setFormData] = useState({})
    const [loginLoading, setLoginLoading] = useState(false)
    const [codeLoading, setCodeLoading] = useState(false)
    const [countdown, setCountdown] = useState(0)
    const [firstMAC, setFirstMAC] = useState(false)
    const [passwordVisible, setPasswordVisible] = useState(false)
    const [showSuggestions, setShowSuggestions] = useState(false)
    const [suggestions, setSuggestions] = useState([])
    const [isFocused, setIsFocused] = useState(false)
    const [bindType, setBindType] = useState(BIND_TYPE.XCARD)

    const timerRef = useRef(null)
    const xcardTipSheetRef = useRef(null)
    const bindTypeSheetRef = useRef(null)
    const aliyunCaptchaRef = useRef(null)
    const currentLang = i18n.language || 'en'
    const t_local = translations[currentLang] || translations.en
    const { replayPendingAction } = useReplayPendingAction()
    const refreshUserProfile = useRefreshUserProfile()

    // React Hook Form 初始化
    const {
        control,
        clearErrors,
        handleSubmit,
        watch,
        setError,
        setValue,
        reset,
        formState: { errors, submitCount },
    } = useForm({
        defaultValues: {
            email: '',
            xcard: '',
            invitationCode: '',
            code: '',
            password: '',
        },
        mode: 'onChange',
    })

    const email = watch('email')
    const isXcardBind = bindType === BIND_TYPE.XCARD

    const bindTypeLeftIcon = (
        <View style={styles.bindTypeSelectorRow}>
            <Pressable
                style={styles.bindTypeSelector}
                onPress={() => bindTypeSheetRef.current?.open()}
                hitSlop={8}
            >
                <AppText
                    className="text-[--color-text]"
                    style={styles.bindTypeText}
                    fontFamily="medium"
                    numberOfLines={1}
                >
                    {isXcardBind ? t_local.stonks_bind_type_xcard : t_local.stonks_bind_type_invite}
                </AppText>
                <DownArrow size={proportionalScale(16)} />
            </Pressable>
            <View className="bg-[--color-border-line]" style={styles.bindTypeDivider} />
        </View>
    )

    const handleSelectBindType = (type) => {
        if (type !== bindType) {
            setBindType(type)
            setValue('xcard', '', { shouldValidate: false, shouldDirty: false })
            setValue('invitationCode', '', { shouldValidate: false, shouldDirty: false })
            clearErrors(['xcard', 'invitationCode'])
        }
        bindTypeSheetRef.current?.close()
    }

    const handleFieldChange = (name, text, onChange) => {
        if (onChange) {
            onChange(text)
        } else {
            setValue(name, text, {
                shouldValidate: true,
                shouldDirty: true,
            })
        }

        if (!text.trim()) {
            clearErrors(name)
        }
    }

    const startCountdown = () => {
        setCountdown(60)
        if (timerRef.current) clearInterval(timerRef.current)
        timerRef.current = setInterval(() => {
            setCountdown((prev) => {
                if (prev <= 1) {
                    clearInterval(timerRef.current)
                    return 0
                }
                return prev - 1
            })
        }, 1000)
    }

    const handleSendCode = async () => {
        if (codeLoading) return
        try {
            Keyboard.dismiss()
            setCodeLoading(true)

            const captchaResult = await aliyunCaptchaRef.current?.verify()
            if (!captchaResult?.captchaVerifyParam) return

            const response = await xcardUserV3SendRegisterCode({
                email: formData.email,
                code_type: 'register',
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

            if (response.extra.code === 12304) {
                toast.show({
                    message: t_local.stonks_account_exists_autologin,
                    type: 'error',
                })
                initForm(3)
                return
            }

            toast.show({
                message: t('change_email_error_send_failed'),
                type: 'error',
            })
        } catch (error) {
            console.error('发送验证码失败:', error)
            toast.show({
                message: t('change_email_error_send_failed'),
                type: 'error',
            })
        } finally {
            setCodeLoading(false)
        }
    }

    // 1. 确保 formatCardNumber 函数能够正确处理删除
    const formatCardNumber = (value = '') => {
        // 提取数字并限制 16 位
        const numbers = value.replace(/\D/g, '').slice(0, 16)
        // 每 4 位加一个空格
        return numbers.replace(/(\d{4})(?=\d)/g, '$1 ').trim()
    }

    const onSubmit = async (values) => {
        const cleanXcard =
            bindType === BIND_TYPE.XCARD && values.xcard ? values.xcard.replace(/\s/g, '') : ''
        const cleanInvite =
            bindType === BIND_TYPE.INVITE && values.invitationCode ? values.invitationCode : ''
        const currentData = {
            ...formData,
            ...values,
            xcard: cleanXcard,
            invitationCode: cleanInvite,
            bindType,
        }
        setFormData(currentData)

        if (step === 1) {
            setStep(2)
        } else if (step === 2) {
            setLoginLoading(true)
            try {
                Keyboard.dismiss()
                const res = await checkEmailCode({
                    email: currentData.email,
                    email_code: currentData.code,
                    code_type: 'register',
                })

                if (res?.extra?.code === 0 && res?.data?.valid) {
                    setStep(3)
                    return
                }

                const errorMessage = res?.extra?.msg || t_local.login_code_check
                setError('code', {
                    type: 'manual',
                    message: errorMessage,
                })
                toast.show({
                    message: errorMessage,
                    type: 'error',
                })
            } catch (error) {
                console.error('校验注册验证码失败:', error)
                toast.show({
                    message: t_local.stonks_register_failed_retr,
                    type: 'error',
                })
            } finally {
                setLoginLoading(false)
            }
        } else if (step === 3) {
            handleFinalRegister(currentData)
        }
    }
    const storeData = async (value, email, loginPassword = '') => {
        try {
            let passwordVerifier = null
            if (loginPassword) {
                try {
                    passwordVerifier = await createLocalPasswordVerifier(loginPassword)
                } catch (error) {
                    // 不降级保存 MD5；本地验证值生成失败也不应阻断已成功的后端注册。
                    console.error('[passwordVerifier] create failed:', error)
                }
            }
            if (accountFlow === 'add') {
                await clearServiceToken()
                dispatch(resetAppSession())
            }
            await AsyncStorage.setItem('token', value)
            syncToken(value)
            dispatch(setToken(value))
            dispatch(setIsLoggedIn(true))
            const profileRes = await refreshUserProfile()
            await saveAuthenticatedAccount({
                email,
                token: value,
                passwordVerifier,
                profile: profileRes?.data,
            })
            if (email) {
                const userTypeRes = await getUserType({ email })
                if (userTypeRes?.extra?.code === 0) {
                    dispatch(setUserType(userTypeRes.data))
                }
            }
            await replayPendingAction()

            if (accountFlow === 'add') {
                navigation.reset({
                    index: 1,
                    routes: [{ name: 'BottomTabs' }, { name: 'SwitchAccount' }],
                })
                return
            }

            navigation.reset({
                index: 0,
                routes: [{ name: 'LoginSuccess' }],
            })
        } catch (e) {
            console.error('保存token失败:', e)
        }
    }

    const initForm = async (type) => {
        try {
            if (timerRef.current) {
                clearInterval(timerRef.current)
            }
        } catch (err) {
            console.error('[ initForm error ]', err)
        } finally {
            setCountdown(0)
            setFirstMAC(false)
            setBindType(BIND_TYPE.XCARD)
            reset()
            dispatch(setLoginOrRegister('login'))
        }
    }
    const handleFinalRegister = async (data) => {
        setLoginLoading(true)
        try {
            Keyboard.dismiss()
            const encryptedPwd = await md5Password(data.password || '')
            const selectedBindType = data.bindType || bindType
            const res = await xcardUserRegisterV2({
                email: data.email,
                email_code: data.code,
                pwd: encryptedPwd,
                confirm_pwd: encryptedPwd,
                device_id: 'app',
                ...(selectedBindType === BIND_TYPE.INVITE
                    ? { inviteCode: data.invitationCode || '' }
                    : { cardNumber: data.xcard?.replace(/\s/g, '') || '' }),
            })

            if (res.extra.code === 0) {
                toast.show({
                    message: t_local.stonks_register_success,
                    type: 'success',
                })
                recordAccountActivity(ActivityType.PASSWORD_LOGIN_VERIFIED)
                await storeData(res.data?.token, data.email, data.password || '')
                initForm()
            } else {
                toast.show({
                    message: res.extra.msg || t_local.stonks_register_failed_retr,
                    type: 'error',
                })
            }
        } catch (e) {
            console.error(e)
            toast.show({
                message: t_local.stonks_register_failed_retr,
                type: 'error',
            })
        } finally {
            setLoginLoading(false)
        }
    }
    const getFieldError = (name, value) => {
        const err = errors[name]

        if (!err) return undefined
        if (!value?.trim() && submitCount === 0) return undefined

        return err?.message ? String(err.message) : undefined
    }
    const handleClearEmail = () => {
        handleFieldChange('email', '')
        setSuggestions([])
        setShowSuggestions(false)
    }
    const handleEmailChange = (text) => {
        handleFieldChange('email', text)

        if (!text.trim()) {
            setSuggestions([])
            setShowSuggestions(false)
            return
        }

        const atIndex = text.indexOf('@')

        if (atIndex === -1) {
            setSuggestions(DOMAINS.map((domain) => text + domain))
            setShowSuggestions(text.length > 0)
        } else {
            const username = text.substring(0, atIndex)
            const partialDomain = text.substring(atIndex)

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
    const goToLogin = () => {
        if (navigation.canGoBack()) {
            navigation.goBack()
            return
        }

        navigation.reset({
            index: 0,
            routes: [{ name: 'BottomTabs', params: { screen: 'HomePage' } }],
        })
    }
    const titleText = useMemo(() => {
        if (step === 1) return t_local.stonks_welcome_to_msx
        if (step === 2) return t_local.stonks_email_verification
        return t_local.stonks_create_password
    }, [step, t_local])

    useEffect(() => {
        return () => {
            if (timerRef.current) {
                clearInterval(timerRef.current)
            }
        }
    }, [])

    return (
        <View className="flex-1">
            <AliyunCaptcha ref={aliyunCaptchaRef} lang={currentLang} timeout={30000} />
            <HStack className="items-center justify-between w-full">
                <Pressable onPress={() => (step > 1 ? setStep(step - 1) : goToLogin())}>
                    <LoginBack size={proportionalScale(26)} />
                </Pressable>
                {step === 1 && (
                    <Pressable onPress={() => dispatch(setLoginOrRegister('login'))}>
                        <AppText
                            className="text-[16px] font-medium text-[--color-text-green-deep]"
                            style={styles.switchText}
                            fontFamily="medium"
                        >
                            {t_local.login}
                        </AppText>
                    </Pressable>
                )}
            </HStack>

            <View className="flex-1">
                <AppText
                    className="pt-6 text-[24px] font-semibold text-[--color-text]"
                    style={styles.title}
                    fontFamily="semibold"
                >
                    {titleText}
                </AppText>

                <View style={styles.formSection}>
                    {step === 1 && (
                        <>
                            <Controller
                                control={control}
                                name="email"
                                rules={{
                                    required: t_local.stonks_valid_email,
                                    validate: (value) => {
                                        if (!value?.trim()) {
                                            return t_local.stonks_valid_email
                                        }

                                        const num =
                                            /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(
                                                value,
                                            ) && value.split('@')[0].length

                                        return num || t_local.stonks_valid_email
                                    },
                                }}
                                render={({ field: { value } }) => (
                                    <FormInput
                                        label={t('commonall_enterfield_title_email')}
                                        value={value}
                                        onFocus={() => setIsFocused(true)}
                                        onBlur={() => setIsFocused(false)}
                                        onChangeText={handleEmailChange}
                                        placeholder={t_local.stonks_input_email_suggestion}
                                        autoCapitalize="none"
                                        keyboardType="email-address"
                                        error={getFieldError('email', value)}
                                        rightIcon={
                                            email ? (
                                                <CloseIcon size={proportionalScale(16)} />
                                            ) : null
                                        }
                                        onPressRightIcon={email ? handleClearEmail : undefined}
                                        containerStyle={styles.inputTopSpacing}
                                        labelStyle={styles.label}
                                        inputWrapperStyle={styles.inputWrapper}
                                        inputStyle={styles.inputText}
                                        errorStyle={styles.errorText}
                                        rightSlotStyle={styles.rightSlotSmall}
                                    />
                                )}
                            />
                            {/* 邮箱后缀建议列表 */}
                            {isFocused && showSuggestions && suggestions.length > 0 && (
                                <View
                                    className="z-50 w-full my-2 bg-[--color-background-primary80] rounded-xl "
                                    style={styles.suggestionList}
                                >
                                    {suggestions.map((item) => (
                                        <Pressable
                                            key={item}
                                            className="p-3 border-b border-[--color-border-weak] last:border-b-0"
                                            style={styles.suggestionItem}
                                            onPress={() => {
                                                setValue('email', item, { shouldValidate: true })
                                                setShowSuggestions(false)
                                            }}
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
                            <HStack
                                className="items-center mt-6 mb-2"
                                style={styles.sectionLabelRow}
                            >
                                <AlignAndroidText
                                    className="text-[14px] text-[--color-text]"
                                    style={styles.sectionLabel}
                                >
                                    {t_local.stonks_bind_optional}
                                </AlignAndroidText>
                                {isXcardBind ? (
                                    <Pressable onPress={() => xcardTipSheetRef.current?.open()}>
                                        <Icon
                                            icon="&#xe6b9;"
                                            size={proportionalScale(14)}
                                            className="text-[--color-text-disabled]"
                                        />
                                    </Pressable>
                                ) : null}
                            </HStack>

                            {isXcardBind ? (
                                <Controller
                                    control={control}
                                    name="xcard"
                                    rules={{
                                        validate: (value) => {
                                            if (!value) return true
                                            const pureNumber = value.replace(/\s/g, '')
                                            return (
                                                /^\d{16}$/.test(pureNumber) ||
                                                t_local.stonks_invalid_xcard_number
                                            )
                                        },
                                    }}
                                    render={({ field: { value, onChange } }) => (
                                        <FormInput
                                            placeholder={t_local.stonks_input_bind_xcard}
                                            keyboardType="numeric"
                                            value={value}
                                            onChangeText={(text) =>
                                                onChange(formatCardNumber(text))
                                            }
                                            error={errors.xcard?.message}
                                            inputWrapperStyle={styles.inputWrapper}
                                            inputStyle={styles.inputText}
                                            errorStyle={styles.errorText}
                                            leftIcon={bindTypeLeftIcon}
                                        />
                                    )}
                                />
                            ) : (
                                <Controller
                                    control={control}
                                    name="invitationCode"
                                    render={({ field: { value, onChange } }) => (
                                        <FormInput
                                            placeholder={t_local.stonks_input_bind_invite}
                                            value={value}
                                            onChangeText={onChange}
                                            autoCapitalize="none"
                                            inputWrapperStyle={styles.inputWrapper}
                                            inputStyle={styles.inputText}
                                            leftIcon={bindTypeLeftIcon}
                                        />
                                    )}
                                />
                            )}
                        </>
                    )}

                    {step === 2 && (
                        <>
                            <AppText
                                className=" text-[14px] text-[--color-text-weak] leading-5"
                                style={styles.descriptionText}
                                fontFamily="regular"
                                useFontForAllLanguages
                            >
                                {t_local.stonks_input_email_2} {formData.email}{' '}
                                {t_local.stonks_received_verification_code}
                                {t_local.stonks_input_within_10_minutes}
                            </AppText>
                            <Controller
                                control={control}
                                name="code"
                                rules={{
                                    required: {
                                        value: true,
                                        message: t_local.login_code_check,
                                    },
                                    pattern: {
                                        value: /^\d{6}$/,
                                        message: t_local.login_code_check,
                                    },
                                }}
                                render={({ field: { value, onChange } }) => (
                                    <FormInput
                                        label={t_local.security_email_code}
                                        placeholder={t_local.stonks_input_captcha}
                                        keyboardType="number-pad"
                                        maxLength={6}
                                        value={value}
                                        onChangeText={onChange}
                                        error={errors.code?.message}
                                        labelStyle={styles.label}
                                        inputWrapperStyle={styles.inputWrapper}
                                        containerStyle={styles.inputTopSpacing}
                                        inputStyle={styles.inputText}
                                        errorStyle={styles.errorText}
                                        rightIcon={
                                            codeLoading ? (
                                                <ActivityIndicator size="small" />
                                            ) : (
                                                <Pressable
                                                    className={`rounded-lg px-2 py-2 ${countdown > 0 ? 'bg-[--color-text-placeholder]' : 'bg-[--color-text-green]'}`}
                                                    style={styles.sendCodeButton}
                                                    onPress={() => {
                                                        if (countdown === 0) {
                                                            handleSendCode()
                                                        }
                                                    }}
                                                >
                                                    <AppText
                                                        className={`text-[12px] font-medium ${countdown > 0 ? 'text-[--color-text-subtle]' : 'text-[#000]'}`}
                                                        style={styles.sendCodeText}
                                                        useFontForAllLanguages
                                                        fontFamily="medium"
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
                                    />
                                )}
                            />
                            <Pressable
                                className="flex-row items-center mt-4"
                                style={styles.helperRow}
                                onPress={() => setMACCodeModal(true)}
                            >
                                <Icon
                                    icon="&#xe6b9;"
                                    size={proportionalScale(13)}
                                    className="mr-1 text-[--color-text-green-deep]"
                                />
                                <AlignAndroidText
                                    className="text-[13px] font-medium text-[--color-text-green-deep]"
                                    style={styles.helperText}
                                >
                                    {t_local.stonks_code_not_received}
                                </AlignAndroidText>
                            </Pressable>
                        </>
                    )}

                    {step === 3 && (
                        <>
                            <VStack className="mb-6" style={styles.passwordTipList}>
                                <AppText
                                    className="text-[14px] text-[--color-text-weak]"
                                    style={styles.passwordTipText}
                                    fontFamily="regular"
                                >
                                    {t_local.stonks_password_rule_length}
                                </AppText>
                                <AppText
                                    className="text-[14px] text-[--color-text-weak]"
                                    style={styles.passwordTipText}
                                    fontFamily="regular"
                                >
                                    {t_local.stonks_password_rule_number}
                                </AppText>
                                <AppText
                                    className="text-[14px] text-[--color-text-weak]"
                                    style={styles.passwordTipText}
                                    fontFamily="regular"
                                >
                                    {t_local.stonks_password_rule_letter}
                                </AppText>
                            </VStack>
                            <Controller
                                control={control}
                                name="password"
                                rules={{
                                    required: true,
                                    pattern:
                                        /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d!@#$%^&*()_\-+=<>?{}[\]~]{8,16}$/,
                                }}
                                render={({ field: { value, onChange } }) => (
                                    <FormInput
                                        label={t_local.stonks_password}
                                        secureTextEntry={!passwordVisible}
                                        value={value}
                                        onChangeText={onChange}
                                        placeholder={t_local.stonks_input_password}
                                        labelStyle={styles.label}
                                        inputWrapperStyle={styles.inputWrapper}
                                        inputStyle={styles.inputText}
                                        errorStyle={styles.errorText}
                                        rightIcon={
                                            !passwordVisible ? (
                                                <Icon
                                                    size={proportionalScale(16)}
                                                    className="ml-2 text-[--color-icon-subtle]"
                                                    icon="&#xe6b6;"
                                                />
                                            ) : (
                                                <Icon
                                                    size={proportionalScale(16)}
                                                    className="ml-2 text-[--color-icon-subtle]"
                                                    icon="&#xe6b7;"
                                                />
                                            )
                                        }
                                        onPressRightIcon={() =>
                                            setPasswordVisible(!passwordVisible)
                                        }
                                        error={errors.password ? t_local.login_password_rule : ''}
                                    />
                                )}
                            />
                        </>
                    )}

                    <AppButton
                        className="mt-8 rounded-full"
                        onPress={handleSubmit(onSubmit)}
                        loading={loginLoading}
                        style={styles.actionButton}
                        textStyle={styles.actionButtonText}
                    >
                        {step === 1 ? t_local.stonks_create_account_v2 : t_local.stonks_continue}
                    </AppButton>
                </View>
            </View>
            <BottomCard ref={xcardTipSheetRef} scrollEnabled={false}>
                <View style={styles.tipSheetContent}>
                    <AppText
                        className="text-[--color-text]"
                        style={styles.tipSheetTitle}
                        fontFamily="medium"
                    >
                        {t('common_notice')}
                    </AppText>
                    <AppText
                        className="text-[--color-text-weak]"
                        style={styles.tipSheetBody}
                        fontFamily="regular"
                    >
                        {t_local.stonks_xcard_card_number_required_tip}
                    </AppText>
                </View>
            </BottomCard>
            <BottomCard ref={bindTypeSheetRef} scrollEnabled={false}>
                <Pressable
                    style={styles.bindTypeSheetOption}
                    onPress={() => handleSelectBindType(BIND_TYPE.XCARD)}
                >
                    <AppText
                        className="text-[--color-text]"
                        style={styles.bindTypeSheetOptionText}
                        fontFamily="medium"
                    >
                        {t_local.stonks_bind_xcard_option}
                    </AppText>
                    {isXcardBind ? <ChooseIcon size={proportionalScale(20)} /> : null}
                </Pressable>
                <Pressable
                    style={styles.bindTypeSheetOption}
                    onPress={() => handleSelectBindType(BIND_TYPE.INVITE)}
                >
                    <AppText
                        className="text-[--color-text]"
                        style={styles.bindTypeSheetOptionText}
                        fontFamily="medium"
                    >
                        {t_local.stonks_bind_type_invite}
                    </AppText>
                    {!isXcardBind ? <ChooseIcon size={proportionalScale(20)} /> : null}
                </Pressable>
            </BottomCard>
        </View>
    )
}

export default RegisterComponents
