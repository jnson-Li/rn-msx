import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
    ActivityIndicator,
    Keyboard,
    Linking,
    Platform,
    Pressable,
    StyleSheet,
    View,
} from 'react-native'
import * as Clipboard from 'expo-clipboard'
import { Controller, useForm } from 'react-hook-form'
import { Image } from 'expo-image'
import QRCode from 'react-native-qrcode-svg'
import { useTranslation } from 'react-i18next'
import { useNavigation } from '@react-navigation/native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { useSelector } from 'react-redux'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import FormInput from '@/components/FormInput'
import Icon from '@/components/Icon'
import { HStack } from '@/components/ui'
import useCopyText from '@/hooks/useCopyText'
import { useToast } from '@/hooks/useToast.jsx'
import useRefreshUserProfile from '@/hooks/useRefreshUserProfile'
import translations from '@/views/login/components/code-info'
import validator from '@/assets/images/google/validator.png'
import google_bind_authentication from '@/assets/images/google/google_bind_auth.png'
import { setup2FA, enable2FA, sendEmailCodeVerify } from '@/api/auth'
import { recordAccountActivity, ActivityType } from '@/utils/accountActivity'
import { navigateToUserCenterSecurityTab } from '@/utils/userCenterSecurityNav'
import CodePromptModal from './CodePromptModal'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const getResponseCode = (response) => response?.extra?.code ?? response?.code
const getResponseMsg = (response) => response?.extra?.msg ?? response?.msg

const styles = StyleSheet.create({
    page: {
        flex: 1,
    },
    content: {
        flexGrow: 1,
        paddingHorizontal: proportionalScale(16),
        paddingTop: proportionalVerticalScale(16),
        paddingBottom: proportionalVerticalScale(32),
    },
    paragraph: {
        marginTop: proportionalVerticalScale(12),
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(22),
        paddingHorizontal: proportionalScale(44),
    },
    inputTopSpacing: {
        marginTop: proportionalVerticalScale(24),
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
    rightSlot: {
        minWidth: proportionalScale(96),
    },
    helperButton: {
        paddingHorizontal: proportionalScale(8),
        paddingVertical: proportionalVerticalScale(6),
        borderRadius: proportionalScale(8),
    },
    helperButtonText: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalVerticalScale(16),
    },
    primaryButton: {
        marginTop: proportionalVerticalScale(32),
        height: proportionalVerticalScale(44),
        borderRadius: proportionalScale(12),
    },
    primaryButtonText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(22),
    },
    appLogo: {
        width: proportionalScale(96),
        height: proportionalScale(96),
    },
    appRowImage: {
        width: proportionalScale(74),
        height: proportionalScale(74),
    },
    downloadButton: {
        paddingHorizontal: proportionalScale(12),
        marginTop: proportionalVerticalScale(12),
        minWidth: proportionalScale(132),
        height: proportionalVerticalScale(40),
        borderRadius: proportionalScale(20),
    },
    tipCard: {
        marginTop: proportionalVerticalScale(16),
        borderRadius: proportionalScale(12),
        paddingHorizontal: proportionalScale(12),
        paddingVertical: proportionalVerticalScale(12),
    },
    tipText: {
        flex: 1,
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalVerticalScale(18),
    },
    qrWrapper: {
        alignSelf: 'center',
        marginTop: proportionalVerticalScale(24),
        padding: proportionalScale(8),
        borderRadius: proportionalScale(12),
        backgroundColor: '#FFFFFF',
    },
    secretCard: {
        marginTop: proportionalVerticalScale(20),
        borderRadius: proportionalScale(12),
        paddingHorizontal: proportionalScale(12),
        paddingVertical: proportionalVerticalScale(12),
    },
    secretText: {
        flex: 1,
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(20),
    },
    appImageContainer: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
})

const GoogleVerification = () => {
    const { t, i18n } = useTranslation()
    const navigation = useNavigation()
    const insets = useSafeAreaInsets()
    const refreshUserProfile = useRefreshUserProfile()
    const toast = useToast()
    const { copyToClipboard } = useCopyText()
    const { userInfo } = useSelector((state) => state.user)
    const [step, setStep] = useState(1)
    const [codeLoading, setCodeLoading] = useState(false)
    const [countdown, setCountdown] = useState(0)
    const [firstMAC, setFirstMAC] = useState(false)
    const [MACCodeModal, setMACCodeModal] = useState(false)
    const [googleSecret, setGoogleSecret] = useState(null)

    const timerRef = useRef(null)
    const [bindLoading, setBindLoading] = useState(false)
    const currentLang = i18n.language || 'en'
    const t_local = translations[currentLang] || translations.en
    const {
        control,
        clearErrors,
        handleSubmit,
        setValue,
        formState: { errors },
    } = useForm({
        defaultValues: {
            code: '',
            googlecode: '',
        },
        mode: 'onChange',
    })

    const handleFieldChange = (name, text, onChange) => {
        const nextText = typeof text === 'string' ? text : ''
        onChange?.(nextText)
        if (!nextText.trim()) {
            clearErrors(name)
        }
    }

    const getFieldError = (name, value) => {
        if (!value?.trim()) return undefined
        return errors[name]?.message ? String(errors[name]?.message) : undefined
    }

    const showToast = (message, type = 'error') => {
        toast.show({
            message,
            type,
        })
    }

    const handleCopySecret = async () => {
        const secret = googleSecret?.secret || ''
        if (!secret) return

        try {
            await Clipboard.setStringAsync(secret)
            showToast(t('commonall_toast_text_copied'), 'success')
        } catch (err) {
            console.error('无法复制密钥内容：', err)
        }
    }

    const openStore = async (iosUrl, androidUrl, fallbackUrl) => {
        try {
            const url =
                Platform.OS === 'ios'
                    ? iosUrl
                    : Platform.OS === 'android'
                      ? androidUrl
                      : fallbackUrl
            await Linking.openURL(url)
        } catch (error) {
            console.error('打开链接失败:', error)
        }
    }

    const handleDownload = () =>
        openStore(
            'https://apps.apple.com/app/google-authenticator/id388497605',
            'https://play.google.com/store/apps/details?id=com.google.android.apps.authenticator2',
            'https://support.google.com/accounts/answer/1066447',
        )

    const handleDownloadMicrosoftAuthenticator = () =>
        openStore(
            'https://apps.apple.com/app/microsoft-authenticator/id983156458',
            'https://play.google.com/store/apps/details?id=com.azure.authenticator',
            'https://support.microsoft.com/account-billing/use-microsoft-authenticator-app-9783c865-0308-4f47-8af0-93e4d2d9e0b5',
        )

    const startCountdown = () => {
        setCountdown(60)
        if (timerRef.current) {
            clearInterval(timerRef.current)
        }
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
            const response = await sendEmailCodeVerify({
                email: userInfo?.email,
                code_type: '2fa_enable',
            })
            if (getResponseCode(response) === 0) {
                showToast(t('bind_email_success_sent'), 'success')
                setFirstMAC(true)
                startCountdown()
            } else {
                showToast(getResponseMsg(response) || t('change_email_error_send_failed'))
            }
        } catch (error) {
            console.error('发送验证码失败:', error)
            showToast(t('change_email_error_send_failed'))
        } finally {
            setCodeLoading(false)
        }
    }

    const setup2FAHandler = async ({ code }) => {
        if (bindLoading) return
        Keyboard.dismiss()
        try {
            setBindLoading(true)
            const response = await setup2FA({
                email_code: code,
                type: '',
            })
            if (getResponseCode(response) === 0 && response?.data) {
                setGoogleSecret(response.data)
                setStep(3)
            } else {
                showToast(getResponseMsg(response) || t('change_email_error_send_failed'))
            }
        } catch (error) {
            console.error('绑定操作失败:', error)
            showToast(t('change_email_error_send_failed'))
        } finally {
            setBindLoading(false)
        }
    }

    const verification2FA = async ({ googlecode }) => {
        if (bindLoading) return
        Keyboard.dismiss()
        try {
            setBindLoading(true)
            const response = await enable2FA({
                '2fa_code': googlecode,
                type: '',
            })
            if (getResponseCode(response) === 0) {
                await refreshUserProfile()
                recordAccountActivity(ActivityType.BIND_2FA)
                // showToast(t_local.stonks_authenticator_app_bind_success, 'success')
                // navigation.goBack()
                navigateToUserCenterSecurityTab(navigation, {
                    successToast: t_local.stonks_authenticator_app_bind_success,
                })
            } else {
                showToast(getResponseMsg(response) || t_local.stonks_valid_captcha_6digits)
            }
        } catch (error) {
            console.error('操作失败:', error)
            showToast(t('change_email_error_send_failed'))
        } finally {
            setBindLoading(false)
        }
    }

    const handlePasteClick = async () => {
        try {
            const clipboardText = await Clipboard.getStringAsync()
            setValue('googlecode', clipboardText, {
                shouldValidate: true,
                shouldDirty: true,
            })
        } catch (err) {
            console.error('无法读取剪贴板内容：', err)
        }
    }

    const titleTitle = useMemo(() => {
        if (step === 1) return t_local.stonks_authenticator_app_install
        if (step === 2) return t_local.security_verification
        return t_local.stonks_authenticator_app_setup
    }, [step, t_local])

    useLayoutEffect(() => {
        navigation.setOptions({
            title: titleTitle,
        })
    }, [navigation, titleTitle])

    useEffect(() => {
        return () => {
            if (timerRef.current) {
                clearInterval(timerRef.current)
            }
        }
    }, [])

    return (
        <View className="flex-1 bg-[--bg-color]" style={styles.page}>
            <KeyboardAwareScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={[
                    styles.content,
                    { paddingBottom: insets.bottom + proportionalVerticalScale(32) },
                ]}
                extraHeight={proportionalVerticalScale(100)}
                extraScrollHeight={proportionalVerticalScale(72)}
                enableOnAndroid
                enableAutomaticScroll
                keyboardOpeningTime={0}
                showsVerticalScrollIndicator={false}
            >
                {step === 1 ? (
                    <View className="flex-1">
                        <HStack className="items-start justify-center gap-6 mt-6">
                            <View style={styles.appImageContainer}>
                                <Image
                                    source={google_bind_authentication}
                                    style={styles.appLogo}
                                    contentFit="contain"
                                />
                                <AppButton
                                    type="gray"
                                    style={styles.downloadButton}
                                    textStyle={styles.helperButtonText}
                                    onPress={handleDownload}
                                >
                                    {t_local.google_download_from_store}
                                </AppButton>
                            </View>
                            <View style={styles.appImageContainer}>
                                <View
                                    className="flex-col items-center justify-center"
                                    style={styles.appLogo}
                                >
                                    <Image
                                        source={validator}
                                        style={styles.appRowImage}
                                        contentFit="contain"
                                    />
                                </View>
                                <AppButton
                                    type="gray"
                                    style={styles.downloadButton}
                                    textStyle={styles.helperButtonText}
                                    onPress={handleDownloadMicrosoftAuthenticator}
                                >
                                    {t_local.google_download_from_store}
                                </AppButton>
                            </View>
                        </HStack>

                        <AppButton
                            type="green"
                            style={styles.primaryButton}
                            textStyle={styles.primaryButtonText}
                            onPress={() => setStep(2)}
                        >
                            {t('stonks_next_step')}
                        </AppButton>
                    </View>
                ) : null}

                {step === 2 ? (
                    <View>
                        <Controller
                            control={control}
                            name="code"
                            rules={{
                                validate: (value) =>
                                    /^\d{6}$/.test(value || '') || t_local.login_code_check,
                            }}
                            render={({ field: { onChange, onBlur, value } }) => (
                                <FormInput
                                    label={t_local.security_email_code}
                                    value={value ?? ''}
                                    onChangeText={(text) =>
                                        handleFieldChange('code', text, onChange)
                                    }
                                    onBlur={onBlur}
                                    placeholder={t_local.stonks_input_captcha}
                                    keyboardType="number-pad"
                                    error={getFieldError('code', value)}
                                    containerStyle={styles.inputTopSpacing}
                                    labelStyle={styles.label}
                                    inputWrapperStyle={styles.inputWrapper}
                                    inputStyle={styles.inputText}
                                    errorStyle={styles.errorText}
                                    rightSlotStyle={styles.rightSlot}
                                    rightIcon={
                                        <HStack className="items-center gap-2">
                                            {codeLoading ? (
                                                <ActivityIndicator size="small" />
                                            ) : (
                                                <Pressable
                                                    className={`rounded-lg px-2 py-2 ${
                                                        countdown > 0
                                                            ? 'bg-[--color-text-placeholder]'
                                                            : 'bg-[--color-text-green]'
                                                    }`}
                                                    style={styles.helperButton}
                                                    onPress={() => {
                                                        if (countdown > 0) return
                                                        handleSendCode()
                                                    }}
                                                >
                                                    <AppText
                                                        className={`${
                                                            countdown > 0
                                                                ? 'text-[--color-text-subtle]'
                                                                : 'text-[#000]'
                                                        }`}
                                                        style={styles.helperButtonText}
                                                        fontFamily="regular"
                                                        useFontForAllLanguages
                                                    >
                                                        {countdown > 0
                                                            ? `${t_local.login_code_time}${countdown}S`
                                                            : !firstMAC
                                                              ? t_local.login_send_code
                                                              : t_local.login_resend_code}
                                                    </AppText>
                                                </Pressable>
                                            )}
                                            <Pressable onPress={() => setMACCodeModal(true)}>
                                                <Icon
                                                    size={16}
                                                    className="text-[--color-icon-weak]"
                                                    icon="&#xe6b9;"
                                                />
                                            </Pressable>
                                        </HStack>
                                    }
                                />
                            )}
                        />

                        <AppButton
                            type="green"
                            style={styles.primaryButton}
                            textStyle={styles.primaryButtonText}
                            loading={bindLoading}
                            onPress={handleSubmit(setup2FAHandler)}
                        >
                            {t('stonks_next_step')}
                        </AppButton>
                    </View>
                ) : null}

                {step === 3 ? (
                    <View>
                        <HStack
                            className="items-center gap-2 bg-[--color-border-header]"
                            style={styles.tipCard}
                        >
                            <Icon size={14} className="text-[--color-text]" icon="&#xe6b9;" />
                            <AppText
                                className="text-[--color-text]"
                                style={styles.tipText}
                                fontFamily="regular"
                            >
                                {t_local.google_save_key_tip}
                            </AppText>
                        </HStack>

                        <View style={styles.qrWrapper}>
                            <QRCode value={googleSecret?.qr_code || ''} size={150} level="M" />
                        </View>

                        <AppText
                            className="text-[--color-text] text-center"
                            style={styles.paragraph}
                            fontFamily="regular"
                        >
                            {t_local.stonks_authenticator_app_scan_qr_or_key}
                        </AppText>

                        <HStack
                            className="items-center gap-3 bg-[--color-border-header]"
                            style={styles.secretCard}
                        >
                            <AppText
                                className="text-[--color-text]"
                                style={styles.secretText}
                                fontFamily="regular"
                                useFontForAllLanguages
                            >
                                {googleSecret?.secret || '--'}
                            </AppText>
                            <Pressable onPress={handleCopySecret}>
                                <AppText
                                    className="text-[--color-text-green-deep]"
                                    fontFamily="medium"
                                >
                                    {t('colisting_share_btn_copy_link')}
                                </AppText>
                            </Pressable>
                        </HStack>

                        <Controller
                            control={control}
                            name="googlecode"
                            rules={{
                                validate: (value) =>
                                    /^\d{6}$/.test(value || '') ||
                                    t_local.stonks_valid_captcha_6digits,
                            }}
                            render={({ field: { onChange, onBlur, value } }) => (
                                <FormInput
                                    label={t_local.stonks_authenticator_app_code}
                                    value={value ?? ''}
                                    onChangeText={(text) =>
                                        handleFieldChange('googlecode', text, onChange)
                                    }
                                    onBlur={onBlur}
                                    placeholder={t_local.stonks_input_captcha}
                                    keyboardType="number-pad"
                                    error={getFieldError('googlecode', value)}
                                    containerStyle={styles.inputTopSpacing}
                                    labelStyle={styles.label}
                                    inputWrapperStyle={styles.inputWrapper}
                                    inputStyle={styles.inputText}
                                    errorStyle={styles.errorText}
                                    rightIcon={
                                        <Pressable onPress={handlePasteClick}>
                                            <AppText
                                                className="text-[--color-text-green-deep]"
                                                fontFamily="medium"
                                            >
                                                {t_local.security_paste}
                                            </AppText>
                                        </Pressable>
                                    }
                                />
                            )}
                        />

                        <AppButton
                            type="green"
                            style={styles.primaryButton}
                            textStyle={styles.primaryButtonText}
                            loading={bindLoading}
                            onPress={handleSubmit(verification2FA)}
                        >
                            {t('stonks_next_step')}
                        </AppButton>
                    </View>
                ) : null}
            </KeyboardAwareScrollView>

            <CodePromptModal isOpen={MACCodeModal} onClose={() => setMACCodeModal(false)} />
        </View>
    )
}
export default GoogleVerification
