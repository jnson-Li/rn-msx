import { useSafeAreaInsets } from 'react-native-safe-area-context'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import { scale } from '@/utils/size-matters'
import { jsTheme } from '@/theme/jstheme'
import { obfuscateEmailShort } from '@/utils/utils'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Pressable, ScrollView, View, StyleSheet } from 'react-native'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { OtpInput } from 'react-native-otp-entry'
import { useNavigation } from '@react-navigation/core'
import { useLocalAuth } from '@/hooks/useLocalAuth'
import AliyunCaptcha from '@/components/AliyunCaptcha'
import { Spinner } from '@/components/ui/spinner'
import { sendEmailCode, checkEmailCode, changePayPassword2FaAPI } from '@/api/auth'
import { useToast } from '@/hooks/useToast.jsx'
import * as Clipboard from 'expo-clipboard'

const CODE_LENGTH = 6

export default function PassKeySecurityVerification() {
    const { userInfo, theme } = useSelector((state) => state.user)
    const insets = useSafeAreaInsets()
    const navigation = useNavigation()
    const { t, i18n } = useTranslation()
    const toast = useToast()
    const { authentication } = useLocalAuth()

    const [emailCode, setEmailCode] = useState('')
    const [googleCode, setGoogleCode] = useState('')
    const [emailError, setEmailError] = useState(false)
    const [googleError, setGoogleError] = useState(false)
    const [resendCountdown, setResendCountdown] = useState(0)
    const [sending, setSending] = useState(false)
    const [verifying, setVerifying] = useState(false)
    const [succeeded, setSucceeded] = useState(false)
    const resendCountdownTimerRef = useRef(null)
    const successTimerRef = useRef(null)
    const aliyunCaptchaRef = useRef(null)
    const googleCodeInputRef = useRef(null)

    useEffect(() => {
        return () => {
            if (resendCountdownTimerRef.current) {
                clearInterval(resendCountdownTimerRef.current)
            }
            if (successTimerRef.current) {
                clearTimeout(successTimerRef.current)
            }
        }
    }, [])

    const startResendCountdown = useCallback(() => {
        setResendCountdown(60)

        if (resendCountdownTimerRef.current) {
            clearInterval(resendCountdownTimerRef.current)
        }

        resendCountdownTimerRef.current = setInterval(() => {
            setResendCountdown((prev) => {
                if (prev <= 1) {
                    clearInterval(resendCountdownTimerRef.current)
                    resendCountdownTimerRef.current = null
                    return 0
                }
                return prev - 1
            })
        }, 1000)
    }, [])

    const handleEmailCodeChange = useCallback((value) => {
        setEmailCode(value)
        setEmailError(false)
    }, [])

    const handleGoogleCodeChange = useCallback((value) => {
        setGoogleCode(value)
        setGoogleError(false)
    }, [])

    const handlePasteGoogleCode = useCallback(async () => {
        try {
            const text = await Clipboard.getStringAsync()
            const digits = (text || '').replace(/\D/g, '').slice(0, 6)
            if (digits) {
                googleCodeInputRef.current?.setValue(digits)
            }
        } catch {
            // 忽略剪贴板读取失败
        }
    }, [])

    const handleResend = useCallback(async () => {
        if (resendCountdown > 0 || sending) return

        setSending(true)
        try {
            // 获取验证码前先通过阿里云滑块验证
            const captchaResult = await aliyunCaptchaRef.current?.verify()
            if (!captchaResult?.captchaVerifyParam) return

            const response = await sendEmailCode({
                code_type: 'passkey_register',
                email: userInfo?.email,
                user_id: 0,
            })
            if (response?.extra?.code === 0) {
                startResendCountdown()
                toast.show({
                    message: t('passkey_security_verification_send_success'),
                    type: 'success',
                })
            } else {
                toast.show({
                    message: response?.extra?.msg || t('passkey_security_verification_send_fail'),
                    type: 'error',
                })
            }
        } catch {
            toast.show({ message: t('passkey_security_verification_send_fail'), type: 'error' })
        } finally {
            setSending(false)
        }
    }, [resendCountdown, sending, startResendCountdown, userInfo?.email, toast, t])

    const handleNext = useCallback(async () => {
        if (emailCode.length !== CODE_LENGTH || googleCode.length !== CODE_LENGTH || verifying)
            return

        setVerifying(true)
        setEmailError(false)
        setGoogleError(false)
        try {
            // 1. 并行校验谷歌验证码与邮件验证码
            const [googleResponse, emailResponse] = await Promise.all([
                changePayPassword2FaAPI({ '2fa_code': googleCode }),
                checkEmailCode({
                    email: userInfo?.email,
                    email_code: emailCode,
                    code_type: 'passkey_register',
                }),
            ])

            const googleOk = googleResponse?.extra?.code === 0
            const emailOk = emailResponse?.extra?.code === 0

            // 分别标红出错的输入框
            if (!googleOk) setGoogleError(true)
            if (!emailOk) setEmailError(true)

            // 2. toast 提示优先级：谷歌验证码 > 邮件验证码
            if (!googleOk) {
                toast.show({
                    message: t('passkey_security_verification_google_code_error'),
                    type: 'error',
                })
                return
            }
            if (!emailOk) {
                toast.show({
                    message: t('passkey_security_verification_email_code_error'),
                    type: 'error',
                })
                return
            }

            // 3. 全部通过 → 指纹/生物识别确认
            await authentication()

            // 4. 全部成功 → 绑定成功，展示成功提示 3 秒后跳转
            toast.show({ message: t('passkey_bind_success'), type: 'success' })
            setSucceeded(true)
            successTimerRef.current = setTimeout(() => {
                navigation.replace('PassKeys')
            }, 3000)
        } catch {
            // 指纹取消/失败：停留在当前页
        } finally {
            setVerifying(false)
        }
    }, [emailCode, googleCode, verifying, userInfo?.email, authentication, navigation, toast, t])

    const palette = theme === 'dark' ? jsTheme.dark : jsTheme.light

    const getOtpTheme = (hasError) => ({
        containerStyle: styles.otpContainer,
        pinCodeContainerStyle: {
            ...styles.otpBox,
            backgroundColor: palette.colorBackgroundPrimary100,
            borderColor: hasError ? palette.colorTextHintError : palette.colorBorderHeader3,
        },
        focusedPinCodeContainerStyle: {
            borderColor: hasError ? palette.colorTextHintError : palette.colorTextGreenDeep,
        },
        pinCodeTextStyle: {
            ...styles.otpText,
            color: palette.colorText,
        },
    })

    return (
        <View style={[styles.page, { paddingBottom: insets.bottom }]}>
            <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.content}>
                    <View className="bg-[--background-color-bg-tip]" style={styles.descContent}>
                        <AppText className="text-[--color-text-warning]">
                            {t('passkey_security_verification_notice')}
                        </AppText>
                    </View>

                    <AppText
                        className="text-[--color-text]"
                        style={styles.verifyCodeTitle}
                        fontFamily="medium"
                    >
                        {t('passkey_security_verification_email_code_title')}
                    </AppText>
                    <AppText className="text-[--color-text-subtle]" style={styles.verifyCodeDesc}>
                        {t('passkey_security_verification_email_code_desc', {
                            email: obfuscateEmailShort(userInfo?.email || ''),
                        })}
                    </AppText>
                    <OtpInput
                        numberOfDigits={CODE_LENGTH}
                        type="numeric"
                        autoFocus
                        focusColor={
                            emailError ? palette.colorTextHintError : palette.colorTextGreenDeep
                        }
                        onTextChange={handleEmailCodeChange}
                        theme={getOtpTheme(emailError)}
                    />
                    <View className="flex-row">
                        {emailError ? (
                            <AppText
                                className="text-[--color-text-hint-error]"
                                style={styles.actionText}
                            >
                                {t('verification_code_error')}
                            </AppText>
                        ) : null}
                        <Pressable
                            disabled={resendCountdown > 0 || sending}
                            onPress={handleResend}
                            className="ml-auto"
                        >
                            <AppText
                                className={
                                    resendCountdown > 0
                                        ? 'text-[--color-text-subtle]'
                                        : 'text-[--color-text-green-deep]'
                                }
                                style={styles.actionText}
                                fontFamily="medium"
                            >
                                {resendCountdown > 0
                                    ? t('passkey_security_verification_resend_countdown', {
                                          seconds: resendCountdown,
                                      })
                                    : t('passkey_security_verification_get_code')}
                            </AppText>
                        </Pressable>
                    </View>

                    <AppText
                        className="text-[--color-text]"
                        style={[styles.verifyCodeTitle, styles.google]}
                        fontFamily="medium"
                    >
                        {t('passkey_security_verification_google_code_title')}
                    </AppText>

                    <AppText className="text-[--color-text-subtle]" style={styles.verifyCodeDesc}>
                        {t('passkey_security_verification_google_code_desc')}
                    </AppText>
                    <OtpInput
                        ref={googleCodeInputRef}
                        numberOfDigits={CODE_LENGTH}
                        type="numeric"
                        autoFocus={false}
                        focusColor={
                            googleError ? palette.colorTextHintError : palette.colorTextGreenDeep
                        }
                        onTextChange={handleGoogleCodeChange}
                        theme={getOtpTheme(googleError)}
                    />
                    <View className="flex-row">
                        {googleError ? (
                            <AppText
                                className="text-[--color-text-hint-error]"
                                style={styles.actionText}
                            >
                                {t('verification_code_error')}
                            </AppText>
                        ) : null}
                        <Pressable className="ml-auto" onPress={handlePasteGoogleCode}>
                            <AppText
                                className="text-[--color-text-green-deep]"
                                style={styles.actionText}
                                fontFamily="medium"
                            >
                                {t('passkey_security_verification_paste')}
                            </AppText>
                        </Pressable>
                    </View>

                    <AppButton
                        type="contrast"
                        disabled={
                            emailCode.length !== CODE_LENGTH ||
                            googleCode.length !== CODE_LENGTH ||
                            succeeded
                        }
                        loading={verifying}
                        className="rounded-full mt-auto"
                        style={styles.confirmButton}
                        textStyle={styles.confirmButtonText}
                        onPress={handleNext}
                    >
                        {t('passkey_security_verification_next')}
                    </AppButton>
                </View>
            </ScrollView>

            <AliyunCaptcha ref={aliyunCaptchaRef} lang={i18n.language} timeout={30000} />
            {(verifying || sending) && (
                <View style={styles.loadingOverlay}>
                    <Spinner size="large" color="grey" />
                </View>
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    page: {
        flex: 1,
        paddingHorizontal: scale(20),
        paddingTop: scale(12),
    },
    scroll: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
    },
    content: {
        flex: 1,
        paddingBottom: scale(20),
    },
    descContent: {
        padding: scale(8),
        borderRadius: scale(8),
        marginBottom: scale(32),
    },
    verifyCodeTitle: {
        fontSize: scale(16),
        marginBottom: scale(6),
    },
    verifyCodeDesc: {
        fontSize: scale(14),
    },
    confirmButton: {
        height: scale(44),
    },
    confirmButtonText: {
        fontSize: scale(16),
        fontWeight: '500',
    },
    actionText: {
        fontSize: scale(12),
    },
    google: {
        marginTop: scale(32),
    },
    otpContainer: {
        marginTop: scale(24),
        marginBottom: scale(12),
        gap: scale(8),
    },
    otpBox: {
        flex: 1,
        height: scale(60),
        borderRadius: scale(12),
    },
    otpText: {
        fontSize: scale(24),
    },
    loadingOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0,0,0,0.3)',
    },
})
