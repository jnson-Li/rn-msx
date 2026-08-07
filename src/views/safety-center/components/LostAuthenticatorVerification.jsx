import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ActivityIndicator, Keyboard, Pressable, StyleSheet, View } from 'react-native'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { useSelector } from 'react-redux'
import AppButton from '@/components/AppButton'
import FormInput from '@/components/FormInput'
import Icon from '@/components/Icon'
import { HStack } from '@/components/ui'
import { useToast } from '@/hooks/useToast.jsx'
import translations from '@/views/login/components/code-info'
import { disableLost2FA, sendEmailCodeVerify, setup2FA } from '@/api/auth'
import { md5Password } from '@/utils/crypto'
import CodePromptModal from './CodePromptModal'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'
import AppText from '@/components/AppText'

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
})

const LostAuthenticatorVerification = () => {
    const { t, i18n } = useTranslation()
    const navigation = useNavigation()
    const route = useRoute()
    const insets = useSafeAreaInsets()
    const { userInfo } = useSelector((state) => state.user)
    const toast = useToast()
    const mode = route.params?.mode === 'unbind' ? 'unbind' : 'replace'
    const [codeLoading, setCodeLoading] = useState(false)
    const [countdown, setCountdown] = useState(0)
    const [firstMAC, setFirstMAC] = useState(false)
    const [bindLoading, setBindLoading] = useState(false)
    const [passwordVisible, setPasswordVisible] = useState(false)
    const [MACCodeModal, setMACCodeModal] = useState(false)
    const timerRef = useRef(null)
    const currentLang = i18n.language || 'en'
    const t_local = translations[currentLang] || translations.en
    const {
        control,
        clearErrors,
        handleSubmit,
        formState: { errors },
    } = useForm({
        defaultValues: {
            code: '',
            password: '',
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
                code_type: mode === 'replace' ? '2fa_enable' : '2fa_disable',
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

    const handleSubmitVerification = async ({ code, password }) => {
        if (bindLoading) return
        try {
            Keyboard.dismiss()
            setBindLoading(true)
            const encryptedPwd = await md5Password(password || '')

            if (mode === 'replace') {
                const response = await setup2FA({
                    email_code: code,
                    password: encryptedPwd,
                    type: 'rebind_lost',
                })
                if (getResponseCode(response) === 0 && response?.data) {
                    navigation.navigate({
                        name: 'UnbindGoogleVerification',
                        params: {
                            step: 3,
                            googleSecret: response.data,
                            mode: 'replace',
                        },
                        merge: true,
                    })
                } else {
                    showToast(getResponseMsg(response) || t('change_email_error_send_failed'))
                }
            } else {
                const response = await disableLost2FA({
                    email_code: code,
                    password: encryptedPwd,
                })
                if (getResponseCode(response) === 0) {
                    Keyboard.dismiss()
                    navigation.replace('PendingDisable2FA')
                } else {
                    showToast(getResponseMsg(response) || t('change_email_error_send_failed'))
                }
            }
        } catch (error) {
            console.error('验证器丢失验证失败:', error)
            showToast(t('change_email_error_send_failed'))
        } finally {
            setBindLoading(false)
        }
    }

    useLayoutEffect(() => {
        navigation.setOptions({
            title: t_local.security_verification,
        })
    }, [navigation, t_local])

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
                            onChangeText={(text) => handleFieldChange('code', text, onChange)}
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

                <Controller
                    control={control}
                    name="password"
                    rules={{
                        validate: (value) => {
                            const valid =
                                /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d!@#$%^&*()_\-+=<>?{}[\]~]{8,16}$/.test(
                                    value || '',
                                )
                            return valid || t_local.login_password_rule
                        },
                    }}
                    render={({ field: { onChange, onBlur, value } }) => (
                        <FormInput
                            label={t_local.security_login_password}
                            value={value ?? ''}
                            onChangeText={(text) => handleFieldChange('password', text, onChange)}
                            onBlur={onBlur}
                            placeholder={t_local.stonks_input_password}
                            secureTextEntry={!passwordVisible}
                            autoCapitalize="none"
                            error={getFieldError('password', value)}
                            containerStyle={styles.inputTopSpacing}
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
                            onPressRightIcon={() => setPasswordVisible(!passwordVisible)}
                        />
                    )}
                />

                <AppButton
                    type="green"
                    style={styles.primaryButton}
                    textStyle={styles.primaryButtonText}
                    loading={bindLoading}
                    onPress={handleSubmit(handleSubmitVerification)}
                >
                    {t('stonks_next_step')}
                </AppButton>
            </KeyboardAwareScrollView>

            <CodePromptModal isOpen={MACCodeModal} onClose={() => setMACCodeModal(false)} />
        </View>
    )
}

export default LostAuthenticatorVerification
