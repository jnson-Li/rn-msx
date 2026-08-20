import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Keyboard, Pressable, StyleSheet, View } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'

import { getUserProfile, getUserType, xcardUserLoginV2, xcardUserV3SendLoginCode } from '@/api/auth'
import AliyunCaptcha from '@/components/AliyunCaptcha'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import FormInput from '@/components/FormInput'
import Icon from '@/components/Icon'
import BackuconV2 from '@/assets/icon/BackuconV2'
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

const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d!@#$%^&*()_\-+=<>?{}[\]~]{8,16}$/

export default function ReverifyAccount({ navigation, route }) {
    const dispatch = useDispatch()
    const toast = useToast()
    const { t, i18n } = useTranslation()
    const [step, setStep] = useState(1)
    const email = String(route?.params?.email || '')
        .replace(/\s+/g, '')
        .toLowerCase()
    const [account, setAccount] = useState(null)
    const [password, setPassword] = useState('')
    const [passwordVisible, setPasswordVisible] = useState(false)
    const [passwordError, setPasswordError] = useState('')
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
        if (step === 2) {
            resetField('code')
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
        let active = true

        if (email) {
            getSavedAccount(email).then((savedAccount) => {
                if (active) setAccount(savedAccount)
            })
        }

        return () => {
            active = false
            if (timerRef.current) clearInterval(timerRef.current)
        }
    }, [email])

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
            if (advance) setStep(2)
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
        const profileRes = await getUserProfile({
            skipUnauthorizedLogout: true,
            authToken: token,
        })
        const profileEmail = String(profileRes?.data?.email || '')
            .replace(/\s+/g, '')
            .toLowerCase()
        if (!profileRes?.data || profileEmail !== email) {
            throw new Error('Authenticated profile does not match the requested account')
        }

        await saveAuthenticatedAccount({ email, token, profile: profileRes.data })
        await clearServiceToken()
        await AsyncStorage.setItem('token', token)
        syncToken(token)
        dispatch(resetAppSession())
        dispatch(setToken(token))
        dispatch(setIsLoggedIn(true))
        dispatch(setUserInfo(profileRes.data))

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
                    <View style={styles.profileCard}>
                        <SavedAccountAvatar avatar={account?.avatar} size={64} />
                        <AppText
                            className="text-[--color-text]"
                            style={styles.name}
                            fontFamily="medium"
                        >
                            {getAccountDisplayName(account || { email })}
                        </AppText>
                        <AppText className="text-[--color-text-subtle]" style={styles.email}>
                            {account?.email || email}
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
                                email,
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

            {step === 2 && (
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
