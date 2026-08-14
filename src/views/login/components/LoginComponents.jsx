import React, { useEffect, useMemo, useRef, useState } from 'react'
import { View, Pressable, ActivityIndicator, Keyboard, Platform, StyleSheet } from 'react-native'
import { useForm, Controller } from 'react-hook-form'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { useNavigation } from '@react-navigation/native'
import { useToast } from '@/hooks/useToast.jsx'
import Icon from '@/components/Icon'
import {
    xcardUserLoginV2,
    getUserType,
    setLoginPassword,
    xcardUserV3SendLoginCode,
} from '@/api/auth'
import { get as getPasskey, isSupported as isPasskeySupported } from 'react-native-passkeys'
import { isAndroidPasskeySupported, isPasskeyUserCancelled } from '@/utils/passkeySupport'
import { loginBegin, loginFinish } from '@/api/pass-key'
import PassKeyLoginFailedModal from './PassKeyLoginFailedModal'
import translations from './code-info'
import { md5Password } from '@/utils/crypto'
import { recordAccountActivity, ActivityType } from '@/utils/accountActivity'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { setIsLoggedIn, setLoginOrRegister, setToken, setUserType } from '@/store/slices/userslices'
import { CloseIcon } from '@/assets/icon'
import FormInput from '@/components/FormInput'
import AliyunCaptcha from '@/components/AliyunCaptcha'
import LoginBack from '@/assets/icon/LoginBack'
import AlignAndroidText from '@/components/AlignAndroidText'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import useReplayPendingAction from '@/hooks/useReplayPendingAction'
import useRefreshUserProfile from '@/hooks/useRefreshUserProfile'
import { buildAliyunCaptchaParams } from '@/utils/aliyun-captcha'
import { saveAuthenticatedAccount } from '@/utils/accountStorage'
import { createLocalPasswordVerifier } from '@/utils/passwordVerifier'
import { resetAppSession } from '@/store'
import { syncToken } from '@/views/webview/sync'
import { clearServiceToken } from '@/utils/intercom'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'
import { HStack, VStack } from '@/components/ui'

const DOMAINS = [
    '@gmail.com',
    '@hotmail.com',
    '@yahoo.com',
    '@163.com',
    '@qq.com',
    '@outlook.com',
    '@icloud.com',
]
const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/
const styles = StyleSheet.create({
    switchText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(22),
    },
    title: {
        paddingTop: proportionalVerticalScale(24),
        fontSize: proportionalFontScale(24),
        lineHeight: proportionalVerticalScale(32),
        marginTop: proportionalVerticalScale(10),
    },
    formSection: {
        width: '100%',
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
    descriptionText: {
        paddingTop: proportionalVerticalScale(8),
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(22),
    },
    rightSlotSmall: {
        minWidth: proportionalScale(20),
    },
    rightSlotMedium: {
        minWidth: proportionalScale(24),
    },
    sendCodeButton: {
        borderRadius: proportionalScale(8),
        paddingHorizontal: proportionalScale(8),
        paddingVertical: proportionalVerticalScale(8),
    },
    sendCodeText: {
        fontSize: proportionalFontScale(12),
        // lineHeight: proportionalVerticalScale(16),
    },
    actionButton: {
        marginTop: proportionalVerticalScale(32),
        height: proportionalVerticalScale(44),
        borderRadius: proportionalScale(999),
    },
    actionButtonText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(22),
    },
    helperRow: {
        marginTop: proportionalVerticalScale(16),
        columnGap: proportionalScale(4),
    },
    helperIcon: {
        marginLeft: proportionalScale(8),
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
    orContent: {
        fontSize: proportionalScale(14),
        paddingVertical: proportionalScale(20),
        textAlign: 'center',
    },
    passkeyButton: {
        height: proportionalVerticalScale(44),
    },
})

// 给可能卡住的异步操作加超时兜底，避免系统凭证弹窗不弹起时无限 loading
const withTimeout = (promise, ms, message) => {
    let timer
    const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(message)), ms)
    })
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}

const LoginComponents = ({ redirectTo, accountFlow, setMACCodeModal }) => {
    const navigation = useNavigation()
    const dispatch = useDispatch()
    const { t, i18n } = useTranslation()
    const toast = useToast()

    const [loginLoading, setLoginLoading] = useState(false)
    const [codeLoading, setCodeLoading] = useState(false)
    const [countdown, setCountdown] = useState(0)
    const [firstMAC, setFirstMAC] = useState(false)
    const [passwordVisible, setPasswordVisible] = useState(false)
    const [suggestions, setSuggestions] = useState([])
    const [showSuggestions, setShowSuggestions] = useState(false)
    const [isFocused, setIsFocused] = useState(false)
    const [step, setStep] = useState(1)
    const [formData, setFormData] = useState({})
    const [passkeyFailedVisible, setPasskeyFailedVisible] = useState(false)
    const userType = useSelector((state) => state.user.userType)

    const timerRef = useRef(null)
    const aliyunCaptchaRef = useRef(null)

    const currentLang = i18n.language || 'en'
    const t_local = translations[currentLang] || translations.en
    const { replayPendingAction } = useReplayPendingAction()
    const refreshUserProfile = useRefreshUserProfile()

    const {
        control,
        clearErrors,
        handleSubmit,
        watch,
        trigger,
        setValue,
        reset,
        getValues,
        formState: { errors },
    } = useForm({
        defaultValues: {
            email: '',
            password: '',
            code: '',
        },
        mode: 'onChange',
    })

    const email = watch('email')
    // 邮箱为空或格式不合法时，禁用登录按钮与 passkey 按钮
    const isEmailInvalid = !EMAIL_REGEX.test(email || '')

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

    const getFieldError = (name, value) => {
        if (!value?.trim()) return undefined

        const err = errors[name]
        return err?.message ? String(err.message) : undefined
    }
    const storeData = async (value, loginEmail, loginPassword = '') => {
        try {
            let passwordVerifier = null
            if (loginPassword) {
                try {
                    passwordVerifier = await createLocalPasswordVerifier(loginPassword)
                } catch (error) {
                    // 不降级保存 MD5；本地验证值生成失败也不应阻断已成功的后端登录。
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
                email: loginEmail,
                token: value,
                passwordVerifier,
                profile: profileRes?.data,
            })
            // step1 的 check-user-type 是未登录状态调的，passkey 登录更是完全不经过 step1，
            // store 里的 userType 因此可能一直是 null，首页/资产页的充值入口会把老用户误判成需要绑卡。
            // 这里带 token 再补一次。注意不能 await：请求被 PendingQueen 取消时 promise 永不 settle
            // （request.js 的 `return new Promise(() => {})`），会把后面的跳转一起卡死。
            const typeEmail = (profileRes?.data?.email || loginEmail || '').replace(/\s+/g, '')
            if (typeEmail) {
                getUserType({ email: typeEmail })
                    .then((userTypeRes) => {
                        if (userTypeRes?.extra?.code === 0) {
                            dispatch(setUserType(userTypeRes.data))
                        }
                    })
                    .catch((err) => {
                        console.log('[ storeData getUserType ] >', err)
                    })
            }
            await replayPendingAction()
            if (accountFlow === 'add') {
                navigation.reset({
                    index: 1,
                    routes: [{ name: 'BottomTabs' }, { name: 'SwitchAccount' }],
                })
                return
            }
            if (step === 4) {
                navigation.reset({
                    index: 0,
                    routes: [{ name: 'LoginSuccess' }],
                })
                return
            }
            if (redirectTo) {
                navigation.reset({
                    index: 0,
                    routes: [{ name: 'BottomTabs', params: { screen: redirectTo } }],
                })
            } else {
                navigation.reset({
                    index: 0,
                    routes: [{ name: 'BottomTabs' }],
                })
            }
        } catch (e) {
            console.error('保存token失败:', e)
        }
    }
    const initForm = async (type) => {
        try {
            if (timerRef.current) {
                clearInterval(timerRef.current)
            }
            if (type === 3) {
                dispatch(setLoginOrRegister('register'))
            }
        } catch (err) {
            console.error('[ initForm error ]', err)
        } finally {
            setCountdown(0)
            setFirstMAC(false)
            reset()
        }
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

    // 发送验证码
    const handleSendCode = async (values = {}) => {
        if (codeLoading) return false

        try {
            Keyboard.dismiss()
            setCodeLoading(true)

            const currentFormData = getValues()
            const targetEmail = values.email || formData.email || currentFormData.email
            const encryptedPwd = await md5Password(
                values.password || currentFormData.password || formData.password || '',
            )

            const captchaResult = await aliyunCaptchaRef.current?.verify()
            if (!captchaResult?.captchaVerifyParam) return false

            const response = await xcardUserV3SendLoginCode({
                email: targetEmail,
                pwd: encryptedPwd,
                captcha_verify_param: buildAliyunCaptchaParams(captchaResult),
            })

            if (response.extra.code === 0) {
                toast.show({
                    message: t('bind_email_success_sent'),
                    type: 'success',
                })

                setFirstMAC(true)
                startCountdown()
                return true
            }

            toast.show({
                message: response.extra.msg || t('change_email_error_send_failed'),
                type: 'error',
            })
            return false
        } catch (error) {
            console.error('发送验证码失败:', error)

            toast.show({
                message: t('change_email_error_send_failed'),
                type: 'error',
            })
            return false
        } finally {
            setCodeLoading(false)
        }
    }

    // 发送验证码设置密码
    // const handleSendCodeSetPassword = async () => {
    //     if (codeLoading) return

    //     try {
    //         Keyboard.dismiss()
    //         setCodeLoading(true)

    //         const currentFormData = getValues()
    //         const targetEmail = formData.email || currentFormData.email

    //         const response = await sendEmailCode({
    //             email: targetEmail,
    //             code_type: 'login',
    //         })
    //         console.log('[ response ] >', response)
    //         if (response.extra.code === 0) {
    //             toast.show({
    //                 message: t('bind_email_success_sent'),
    //                 type: 'success',
    //             })

    //             setFirstMAC(true)
    //             startCountdown()
    //         } else {
    //             toast.show({
    //                 message: response.extra.msg || t('change_email_error_send_failed'),
    //                 type: 'error',
    //             })
    //         }
    //     } catch (error) {
    //         console.error('发送验证码失败:', error)

    //         toast.show({
    //             message: t('change_email_error_send_failed'),
    //             type: 'error',
    //         })
    //     } finally {
    //         setCodeLoading(false)
    //     }
    // }
    const onSubmit = async (values) => {
        if (loginLoading) return

        try {
            setLoginLoading(true)

            const normalizedValues = {
                ...values,
                email: (values.email || '').replace(/\s+/g, ''),
            }

            setFormData((prev) => ({ ...prev, ...normalizedValues }))
            Keyboard.dismiss()
            if (step === 1) {
                const res = await getUserType({
                    email: normalizedValues.email,
                })
                if (res.extra.code === 0 && res.data.exists) {
                    dispatch(setUserType(res.data))

                    if (res.data?.isPasswordSet) {
                        setStep(2)
                    } else {
                        setStep(3)
                    }
                } else if (res.extra.code === 0 && !res.data.exists) {
                    toast.show({
                        message: t_local.stonks_account_not_registered_autoregister,
                        type: 'error',
                    })

                    initForm(3)
                } else {
                    toast.show({
                        message: res.extra.msg || t_local.stonks_login_failed_retry,
                        type: 'error',
                    })
                }
            } else if (step === 2) {
                const allData = { ...formData, ...normalizedValues }
                const codeSent = await handleSendCode(allData)
                if (codeSent) {
                    setStep(3)
                }
            } else if (step === 3) {
                const allData = { ...formData, ...normalizedValues }
                const encryptedPwd = await md5Password(allData.password || '')

                const res = await xcardUserLoginV2({
                    email: allData.email,
                    email_code: normalizedValues.code,
                    pwd: encryptedPwd,
                    confirm_pwd: encryptedPwd,
                    device_id: 'app',
                })

                if (res.extra.code === 0) {
                    // 显式传邮箱：initForm 里的 reset() 会清空表单，storeData 里再取就是空的了
                    await storeData(res.data?.token, allData.email || '', allData.password || '')
                    initForm(1, res.data?.token, allData.email || '', res.data?.zendeskToken)
                    recordAccountActivity(ActivityType.PASSWORD_LOGIN_VERIFIED)
                    toast.show({
                        message: t_local.stonks_welcome_back,
                        type: 'success',
                    })
                } else {
                    toast.show({
                        message: res.extra.msg || t_local.stonks_login_failed_retry,
                        type: 'error',
                    })
                }
            } else if (step === 4) {
                const allData = { ...formData, ...normalizedValues }
                const encryptedPwd = await md5Password(allData.password || '')

                const res = await setLoginPassword({
                    email: allData.email,
                    email_code: normalizedValues.code,
                    pwd: encryptedPwd,
                    device_id: 'app',
                })

                if (res.extra.code === 0) {
                    toast.show({
                        message: t_local.stonks_welcome_back,
                        type: 'success',
                    })
                    await storeData(res.data?.token, allData.email || '', allData.password || '')
                    initForm(4, res.data?.token, allData.email || '', res.data?.zendeskToken)
                } else {
                    toast.show({
                        message: res.extra.msg || t_local.stonks_login_failed_retry,
                        type: 'error',
                    })
                }
            }
        } catch (error) {
            console.log('Login Failed:', error)
        } finally {
            setLoginLoading(false)
        }
    }

    function maskEmail(email) {
        if (typeof email !== 'string') return ''

        const [name, domain] = email.split('@')
        if (!name || !domain) return email

        if (name.length <= 4) {
            return `${'*'.repeat(name.length)}@${domain}`
        }

        const visible = name.slice(0, name.length - 4)
        return `${visible}****@${domain}`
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

    const titleText = useMemo(() => {
        if (step === 1) return t_local.welcome_back
        if (step === 2) return t_local.stonks_input_password_v2
        if (step === 3) return t_local.stonks_email_verification
        if (step === 4) return t_local.stonks_create_password
    }, [step, t_local])

    useEffect(() => {
        return () => {
            if (timerRef.current) {
                clearInterval(timerRef.current)
            }
        }
    }, [])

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

    const handlePasskeyLogin = async () => {
        if (loginLoading) return

        const ok = await trigger('email')
        if (!ok) return

        const loginEmail = (getValues('email') || '').replace(/\s+/g, '')

        try {
            if (!isPasskeySupported()) {
                navigation.navigate('PassKeyUnsupported')
                return
                // toast.show({ message: t('passkey_device_not_supported'), type: 'error' })
            }

            // Android 上国产（无稳定 GMS）品牌或无可用凭证提供方的设备，无法使用通行密钥
            if (Platform.OS === 'android') {
                const supported = await isAndroidPasskeySupported()
                if (!supported) {
                    navigation.navigate('PassKeyUnsupported')
                    return
                }
            }

            setLoginLoading(true)
            Keyboard.dismiss()

            // 纯网络请求，超时较短
            const beginRes = await withTimeout(
                loginBegin({ email: loginEmail }),
                20000,
                'PasskeyTimeout',
            )
            if (beginRes?.extra?.code !== 0) {
                setPasskeyFailedVisible(true)
                return
            }

            let assertion
            try {
                const publicKey = beginRes.data?.publicKey ?? beginRes.data
                // 系统凭证/指纹弹窗，给足用户操作时间；若弹窗根本没弹起会在超时后兜底
                assertion = await withTimeout(getPasskey(publicKey), 45000, 'PasskeyTimeout')
                if (!assertion) return
            } catch (error) {
                // 用户取消系统弹窗：静默返回（登录用的是 get，Android code 是 'Passkey Get' 而非 'Passkey Create'）
                if (isPasskeyUserCancelled(error)) return
                // iOS 未录入 Face ID/Touch ID：库在弹窗前直接抛 ERR_BIOMETRIC
                if (error.code === 'ERR_BIOMETRIC') {
                    toast.show({ message: t('passkey_biometric_required'), type: 'error' })
                    return
                }
                toast.show({ message: t('passkey_create_fail'), type: 'error' })
                return
            }

            const finishRes = await loginFinish({
                id: assertion.id,
                rawId: assertion.rawId,
                type: assertion.type || 'public-key',
                response: {
                    authenticatorData: assertion.response.authenticatorData,
                    clientDataJSON: assertion.response.clientDataJSON,
                    signature: assertion.response.signature,
                    userHandle: assertion.response.userHandle,
                },
                deviceId: '',
            })

            if (finishRes?.extra?.code === 0 && finishRes.data?.token) {
                toast.show({ message: t_local.stonks_welcome_back, type: 'success' })
                await storeData(finishRes.data.token, loginEmail)
            } else {
                setPasskeyFailedVisible(true)
            }
        } catch (error) {
            if (error?.message === 'UserCancelled') return
            setPasskeyFailedVisible(true)
        } finally {
            setLoginLoading(false)
        }
    }

    const handleMainButtonPress = async () => {
        if (step === 1) {
            const ok = await trigger('email')
            if (ok) {
                handleSubmit(onSubmit)()
            }
            return
        }

        if (step === 2) {
            const ok = await trigger('password')
            if (ok) {
                handleSubmit(onSubmit)()
            }
            return
        }

        if (step === 3) {
            const ok = await trigger('code')
            if (!userType?.isPasswordSet) {
                setStep(4)
                return
            }
            if (ok) {
                handleSubmit(onSubmit)()
            }
        }

        if (step === 4) {
            const ok = await trigger('password')
            if (ok) {
                handleSubmit(onSubmit)()
            }
            return
        }
    }

    const stepBack = () => {
        if (step > 1) {
            if (step == 4) {
                setStep(step - 1)
            } else if (step == 3) {
                if (userType?.isPasswordSet) {
                    setStep(step - 1)
                } else {
                    setStep(step - 2)
                }
            } else {
                setStep(step - 1)
            }
        } else {
            goToLogin()
        }
    }

    return (
        <View className="flex-1">
            <AliyunCaptcha ref={aliyunCaptchaRef} lang={currentLang} timeout={30000} />
            <PassKeyLoginFailedModal
                visible={passkeyFailedVisible}
                onClose={() => setPasskeyFailedVisible(false)}
            />
            <HStack className="items-center justify-between w-full">
                <Pressable onPress={stepBack}>
                    <LoginBack size={proportionalScale(26)} />
                </Pressable>
                {step === 1 && (
                    <Pressable onPress={() => dispatch(setLoginOrRegister('register'))}>
                        <AppText
                            className="text-[16px] font-medium text-[--color-text-green-deep]"
                            style={styles.switchText}
                            fontFamily="medium"
                        >
                            {t_local.register}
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

                <View className="w-full" style={styles.formSection}>
                    {step === 1 && (
                        <>
                            <Controller
                                control={control}
                                name="email"
                                rules={{
                                    validate: (value) =>
                                        EMAIL_REGEX.test(value || '') || t_local.stonks_valid_email,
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
                        </>
                    )}

                    {step === 2 && (
                        <>
                            <AppText
                                className=" text-[14px] text-[--color-text-weak]"
                                style={styles.descriptionText}
                                fontFamily="regular"
                                useFontForAllLanguages
                            >
                                {maskEmail(formData.email || getValues('email'))}
                            </AppText>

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
                                        label={t_local.stonks_password}
                                        value={value}
                                        onChangeText={(text) =>
                                            handleFieldChange('password', text, onChange)
                                        }
                                        onBlur={onBlur}
                                        placeholder={t_local.stonks_input_password}
                                        secureTextEntry={!passwordVisible}
                                        autoCapitalize="none"
                                        error={getFieldError('password', value)}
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
                    )}

                    {step === 3 && (
                        <>
                            <AppText
                                className="pb-8 text-[14px] text-[--color-text-weak]"
                                style={styles.descriptionText}
                                fontFamily="regular"
                                useFontForAllLanguages
                            >
                                {t_local.stonks_input_email_2 +
                                    ' ' +
                                    maskEmail(formData.email || getValues('email')) +
                                    ' ' +
                                    t_local.stonks_received_verification_code}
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
                                        value={value}
                                        onChangeText={(text) =>
                                            handleFieldChange('code', text, onChange)
                                        }
                                        onBlur={onBlur}
                                        placeholder={t_local.stonks_input_captcha}
                                        keyboardType="number-pad"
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
                                                            ? `${t_local.login_code_time + countdown}S`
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
                        </>
                    )}
                    {step === 4 && (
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
                        onPress={handleMainButtonPress}
                        loading={loginLoading}
                        disabled={step === 1 && isEmailInvalid}
                        type="primary"
                        style={styles.actionButton}
                        textStyle={styles.actionButtonText}
                    >
                        {step < 3 ? t_local.stonks_continue : t_local.stonks_submit}
                    </AppButton>

                    {step === 1 && (
                        <>
                            <AppText
                                className="text-[--color-text] leading-normal"
                                style={styles.orContent}
                            >
                                或
                            </AppText>
                            <AppButton
                                type="darkdeal"
                                className="rounded-full"
                                style={styles.passkeyButton}
                                textStyle={styles.actionButtonText}
                                disabled={loginLoading || isEmailInvalid}
                                onPress={handlePasskeyLogin}
                            >
                                {t('personal_center_passkey_title')}
                            </AppButton>
                        </>
                    )}

                    {step == 2 && (
                        <View className="flex-row justify-start w-full mt-4">
                            <Pressable
                                onPress={() =>
                                    navigation.push('VerificationCode', {
                                        type: 'forget',
                                    })
                                }
                            >
                                <AppText
                                    className="text-[14px] font-medium text-[--color-text-green-deep]"
                                    fontFamily="medium"
                                >
                                    {t_local.login_forgot_password}
                                </AppText>
                            </Pressable>
                        </View>
                    )}

                    {step == 3 && (
                        <Pressable
                            className="flex-row items-center justify-start gap-1 mt-4"
                            style={styles.helperRow}
                            onPress={() => setMACCodeModal(true)}
                        >
                            <Icon
                                size={proportionalScale(14)}
                                className="ml-2 text-[--color-text-green-deep]"
                                style={[styles.helperIcon, { lineHeight: proportionalScale(15) }]}
                                icon="&#xe6b9;"
                            />
                            <AlignAndroidText
                                className="text-[13px] font-medium text-[--color-text-green-deep]"
                                style={styles.helperText}
                            >
                                {t_local.stonks_code_not_received}
                            </AlignAndroidText>
                        </Pressable>
                    )}
                </View>
            </View>
        </View>
    )
}

export default LoginComponents
