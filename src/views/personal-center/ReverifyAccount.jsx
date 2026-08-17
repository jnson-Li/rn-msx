import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Keyboard, Pressable, StyleSheet, View } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'

import { getUserProfile, getUserType, xcardUserLoginV2, xcardUserV3SendLoginCode } from '@/api/auth'
import AliyunCaptcha from '@/components/AliyunCaptcha'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import FormInput from '@/components/FormInput'
import Icon from '@/components/Icon'
import BackuconV2 from '@/assets/icon/BackuconV2'
import EmailIcon from '@/assets/icon/EmailIcon'
import LockIcon from '@/assets/icon/LockIcon'
import { persistor, resetAppSession } from '@/store'
import { setIsLoggedIn, setToken, setUserInfo, setUserType } from '@/store/slices/userslices'
import { useToast } from '@/hooks/useToast'
import { buildAliyunCaptchaParams } from '@/utils/aliyun-captcha'
import { clearServiceToken } from '@/utils/intercom'
import { md5Password } from '@/utils/crypto'
import { recordAccountActivity, ActivityType } from '@/utils/accountActivity'
import {
    getAccountDisplayName,
    getSavedAccount,
    saveAuthenticatedAccount,
} from '@/utils/accountStorage'
import { syncToken } from '@/views/webview/sync'
import LoginEmailCodeField from '@/views/login/components/LoginEmailCodeField'
import translations from '@/views/login/components/code-info'
import SavedAccountAvatar from './components/SavedAccountAvatar'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/
const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d!@#$%^&*()_\-+=<>?{}[\]~]{8,16}$/

export default function ReverifyAccount({ navigation, route }) {
    const dispatch = useDispatch()
    const toast = useToast()
    const { t, i18n } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const [step, setStep] = useState(1)
    const [email, setEmail] = useState(route?.params?.email || '')
    const [account, setAccount] = useState(null)
    const [password, setPassword] = useState('')
    const [passwordVisible, setPasswordVisible] = useState(false)
    const [emailError, setEmailError] = useState('')
    const [passwordError, setPasswordError] = useState('')
    const [nextLoading, setNextLoading] = useState(false)
    const [codeLoading, setCodeLoading] = useState(false)
    const [loginLoading, setLoginLoading] = useState(false)
    const [countdown, setCountdown] = useState(0)
    const [hasSentCode, setHasSentCode] = useState(false)
    const timerRef = useRef(null)
    const aliyunCaptchaRef = useRef(null)

    const currentLang = i18n.language || 'en'
    const tLocal = translations[currentLang] || translations.en
    const {
        control,
        clearErrors,
        trigger,
        getValues,
        resetField,
        formState: { errors },
    } = useForm({
        defaultValues: { code: '' },
        mode: 'onChange',
    })

    const handleBack = () => {
        if (step === 3) {
            resetField('code')
            setStep(2)
            return
        }
        if (step === 2) {
            setPassword('')
            setPasswordError('')
            setStep(1)
            return
        }
        navigation.goBack()
    }

    useLayoutEffect(() => {
        navigation.setOptions({
            title: t('switch_account_reverify_title'),
            headerLeft: () => (
                <Pressable onPress={handleBack} hitSlop={8}>
                    <BackuconV2 size={proportionalScale(24)} />
                </Pressable>
            ),
        })
    }, [navigation, step, t])

    useEffect(() => {
        return () => {
            if (timerRef.current) clearInterval(timerRef.current)
        }
    }, [])

    const startCountdown = () => {
        setCountdown(60)
        if (timerRef.current) clearInterval(timerRef.current)

        timerRef.current = setInterval(() => {
            setCountdown((value) => {
                if (value <= 1) {
                    if (timerRef.current) clearInterval(timerRef.current)
                    return 0
                }
                return value - 1
            })
        }, 1000)
    }

    const handleNext = async () => {
        if (nextLoading) return

        const normalizedEmail = String(email || '')
            .replace(/\s+/g, '')
            .toLowerCase()
        if (!EMAIL_REGEX.test(normalizedEmail)) {
            setEmailError(t('switch_account_invalid_email'))
            return
        }

        Keyboard.dismiss()
        setNextLoading(true)
        try {
            const savedAccount = await getSavedAccount(normalizedEmail)
            if (!savedAccount) {
                setEmailError(t('switch_account_not_on_device'))
                return
            }
            setEmail(normalizedEmail)
            setAccount(savedAccount)
            setEmailError('')
            setStep(2)
        } finally {
            setNextLoading(false)
        }
    }

    const handleSendCode = async ({ advance = false } = {}) => {
        if (codeLoading) return false
        if (!PASSWORD_REGEX.test(password)) {
            setPasswordError(tLocal.login_password_rule)
            return false
        }

        Keyboard.dismiss()
        setCodeLoading(true)
        try {
            const captchaResult = await aliyunCaptchaRef.current?.verify()
            if (!captchaResult?.captchaVerifyParam) return false

            const encryptedPassword = await md5Password(password)
            const response = await xcardUserV3SendLoginCode({
                email,
                pwd: encryptedPassword,
                captcha_verify_param: buildAliyunCaptchaParams(captchaResult),
            })

            if (response?.extra?.code !== 0) {
                toast.show({
                    message: response?.extra?.msg || t('change_email_error_send_failed'),
                    type: 'error',
                })
                return false
            }

            setHasSentCode(true)
            startCountdown()
            toast.show({ message: t('bind_email_success_sent'), type: 'success' })
            if (advance) setStep(3)
            return true
        } catch (error) {
            console.error('[ReverifyAccount] send code failed:', error)
            toast.show({ message: t('change_email_error_send_failed'), type: 'error' })
            return false
        } finally {
            setCodeLoading(false)
        }
    }

    const finishSwitch = async (token) => {
        await clearServiceToken()
        dispatch(resetAppSession())
        await AsyncStorage.setItem('token', token)
        syncToken(token)
        dispatch(setToken(token))
        dispatch(setIsLoggedIn(true))

        const profileRes = await getUserProfile()
        if (profileRes?.data) dispatch(setUserInfo(profileRes.data))
        await saveAuthenticatedAccount({ email, token, profile: profileRes?.data })

        getUserType({ email })
            .then((response) => {
                if (response?.extra?.code === 0) dispatch(setUserType(response.data))
            })
            .catch(() => {})

        await persistor.flush()
        navigation.reset({
            index: 0,
            routes: [{ name: 'BottomTabs' }],
        })
    }

    const handleLogin = async () => {
        if (loginLoading) return
        const valid = await trigger('code')
        if (!valid) return

        Keyboard.dismiss()
        setLoginLoading(true)
        try {
            const encryptedPassword = await md5Password(password)
            const code = getValues('code') || ''
            const response = await xcardUserLoginV2({
                email,
                email_code: code,
                pwd: encryptedPassword,
                confirm_pwd: encryptedPassword,
                device_id: 'app',
            })

            if (response?.extra?.code !== 0 || !response?.data?.token) {
                toast.show({
                    message: response?.extra?.msg || tLocal.stonks_login_failed_retry,
                    type: 'error',
                })
                return
            }

            recordAccountActivity(ActivityType.PASSWORD_LOGIN_VERIFIED)
            await finishSwitch(response.data.token)
            toast.show({ message: tLocal.stonks_welcome_back, type: 'success' })
        } catch (error) {
            console.error('[ReverifyAccount] login failed:', error)
            toast.show({ message: tLocal.stonks_login_failed_retry, type: 'error' })
        } finally {
            setLoginLoading(false)
        }
    }

    return (
        <View className="flex-1 bg-[--bg-color]" style={styles.screen}>
            <AliyunCaptcha ref={aliyunCaptchaRef} lang={currentLang} timeout={30000} />

            {step === 1 && (
                <>
                    <AppText
                        className="text-[--color-text]"
                        style={styles.stepTitle}
                        fontFamily="semibold"
                    >
                        {t('switch_account_sign_in_title')}
                    </AppText>
                    <AppText className="text-[--color-text-weak]" style={styles.stepSubtitle}>
                        {t('switch_account_sign_in_subtitle')}
                    </AppText>
                    <FormInput
                        label={t('switch_account_email_label')}
                        value={email}
                        onChangeText={(value) => {
                            setEmail(value.replace(/\s+/g, ''))
                            if (emailError) setEmailError('')
                        }}
                        autoCapitalize="none"
                        keyboardType="email-address"
                        placeholder={t('switch_account_enter_email')}
                        leftIcon={
                            <EmailIcon
                                size={proportionalScale(20)}
                                fill={theme === 'light' ? '#AFAFAF' : '#8D8D8D'}
                            />
                        }
                        error={emailError}
                        containerStyle={styles.firstStepInput}
                        inputWrapperStyle={styles.inputWrapper}
                        inputStyle={styles.inputText}
                        leftSlotStyle={styles.leftSlot}
                    />
                    <AppButton
                        className="rounded-full"
                        style={styles.nextButton}
                        textStyle={styles.buttonText}
                        loading={nextLoading}
                        onPress={handleNext}
                    >
                        {t('switch_account_next')}
                    </AppButton>
                </>
            )}

            {step === 2 && (
                <>
                    <View style={styles.profileCard}>
                        <SavedAccountAvatar avatar={account?.avatar} size={64} />
                        <AppText
                            className="text-[--color-text]"
                            style={styles.name}
                            fontFamily="medium"
                        >
                            {getAccountDisplayName(account)}
                        </AppText>
                        <AppText className="text-[--color-text-subtle]" style={styles.email}>
                            {account?.email}
                        </AppText>
                        <View style={styles.statusBadge}>
                            <AppText
                                style={styles.statusText}
                                className="text-[--color-text-warning]"
                                fontFamily="medium"
                            >
                                ⓘ {t('switch_account_session_expired')}
                            </AppText>
                        </View>
                    </View>

                    <FormInput
                        label={tLocal.security_login_password}
                        value={password}
                        onChangeText={(value) => {
                            setPassword(value)
                            if (passwordError) setPasswordError('')
                        }}
                        secureTextEntry={!passwordVisible}
                        autoCapitalize="none"
                        placeholder={tLocal.stonks_input_password}
                        leftIcon={<LockIcon size={proportionalScale(20)} />}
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
                        onPressRightIcon={() => setPasswordVisible((value) => !value)}
                        error={passwordError}
                        containerStyle={styles.passwordInput}
                        inputWrapperStyle={styles.inputWrapper}
                        inputStyle={styles.inputText}
                        leftSlotStyle={styles.leftSlot}
                    />

                    <AppButton
                        className="rounded-full"
                        style={styles.verifyButton}
                        textStyle={styles.buttonText}
                        loading={codeLoading}
                        onPress={() => handleSendCode({ advance: true })}
                    >
                        {t('switch_account_verify_login')}
                    </AppButton>

                    <Pressable
                        style={styles.forgotButton}
                        onPress={() =>
                            navigation.push('VerificationCode', {
                                type: 'forget',
                                email: account?.email,
                            })
                        }
                    >
                        <AppText
                            className="text-[--color-text-green-deep]"
                            style={styles.forgotText}
                            fontFamily="medium"
                        >
                            {tLocal.login_forgot_password}
                        </AppText>
                    </Pressable>
                </>
            )}

            {step === 3 && (
                <>
                    <AppText
                        className="text-[--color-text]"
                        style={styles.codeTitle}
                        fontFamily="semibold"
                    >
                        {tLocal.stonks_email_verification}
                    </AppText>
                    <View style={styles.codeField}>
                        <LoginEmailCodeField
                            control={control}
                            errors={errors}
                            clearErrors={clearErrors}
                            email={email}
                            tLocal={tLocal}
                            codeLoading={codeLoading}
                            countdown={countdown}
                            hasSentCode={hasSentCode}
                            onSendCode={handleSendCode}
                        />
                    </View>
                    <AppButton
                        className="rounded-full"
                        style={styles.verifyButton}
                        textStyle={styles.buttonText}
                        loading={loginLoading}
                        onPress={handleLogin}
                    >
                        {tLocal.stonks_submit}
                    </AppButton>
                </>
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    screen: {
        paddingHorizontal: proportionalScale(24),
        paddingTop: proportionalVerticalScale(28),
    },
    stepTitle: {
        marginTop: proportionalVerticalScale(32),
        fontSize: proportionalFontScale(24),
        lineHeight: proportionalVerticalScale(38),
        fontWeight: '600',
    },
    stepSubtitle: {
        marginTop: proportionalVerticalScale(10),
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(22),
    },
    firstStepInput: { marginTop: proportionalVerticalScale(38) },
    nextButton: {
        marginTop: proportionalVerticalScale(20),
        height: proportionalVerticalScale(48),
    },
    buttonText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(24),
        fontWeight: '600',
    },
    profileCard: {
        alignItems: 'center',
        borderRadius: proportionalScale(18),
        backgroundColor: 'rgba(128,128,128,0.07)',
        paddingVertical: proportionalVerticalScale(22),
        paddingHorizontal: proportionalScale(16),
    },
    name: {
        marginTop: proportionalVerticalScale(12),
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalVerticalScale(26),
        fontWeight: '600',
    },
    email: {
        marginTop: proportionalVerticalScale(4),
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(22),
    },
    statusBadge: {
        marginTop: proportionalVerticalScale(14),
        borderRadius: proportionalScale(20),
        backgroundColor: '#FFF3CD',
        paddingHorizontal: proportionalScale(12),
        paddingVertical: proportionalVerticalScale(7),
    },
    statusText: { fontSize: proportionalFontScale(12) },
    passwordInput: { marginTop: proportionalVerticalScale(28) },
    inputWrapper: {
        height: proportionalVerticalScale(52),
        borderRadius: proportionalScale(12),
        paddingHorizontal: proportionalScale(14),
    },
    inputText: { fontSize: proportionalFontScale(16) },
    leftSlot: { marginRight: proportionalScale(10) },
    verifyButton: {
        marginTop: proportionalVerticalScale(24),
        height: proportionalVerticalScale(48),
    },
    forgotButton: {
        alignSelf: 'center',
        marginTop: proportionalVerticalScale(24),
        padding: proportionalScale(8),
    },
    forgotText: { fontSize: proportionalFontScale(14), fontWeight: '600' },
    codeTitle: {
        marginTop: proportionalVerticalScale(18),
        fontSize: proportionalFontScale(24),
        lineHeight: proportionalVerticalScale(34),
        fontWeight: '600',
    },
    codeField: { marginTop: proportionalVerticalScale(24) },
})
