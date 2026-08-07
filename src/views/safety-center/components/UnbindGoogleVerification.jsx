import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Keyboard, Pressable, StyleSheet, View } from 'react-native'
import * as Clipboard from 'expo-clipboard'
import { Controller, useForm } from 'react-hook-form'
import { Image } from 'expo-image'
import QRCode from 'react-native-qrcode-svg'
import { useTranslation } from 'react-i18next'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { useSelector, useDispatch } from 'react-redux'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import FormInput from '@/components/FormInput'
import Icon from '@/components/Icon'
import { HStack } from '@/components/ui'
import { Modal, ModalBackdrop, ModalContent, ModalBody, ModalFooter } from '@/components/ui/modal'
import { Button, ButtonText } from '@/components/ui/button'
import useCopyText from '@/hooks/useCopyText'
import { useToast } from '@/hooks/useToast.jsx'
import useRefreshUserProfile from '@/hooks/useRefreshUserProfile'
import { setUserInfo } from '@/store/slices/userslices'
import translations from '@/views/login/components/code-info'
import google_bind_authentication from '@/assets/images/google/google_bind_auth.png'
import validator from '@/assets/images/google/validator.png'
import { unbind2FA, replace2FA, sendEmailCodeVerify, setup2FA } from '@/api/auth'
import { recordAccountActivity, ActivityType } from '@/utils/accountActivity'
import CodePromptModal from './CodePromptModal'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'
import AlignAndroidText from '@/components/AlignAndroidText'
import DashedUnderlineText from '@/views/home/components/DashedUnderlineText'
import { navigateToUserCenterSecurityTab } from '@/utils/userCenterSecurityNav'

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
    },
    sectionTitle: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(24),
    },
    optionRow: {
        minHeight: proportionalVerticalScale(56),
        paddingVertical: proportionalVerticalScale(16),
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
    lostTipButton: {
        alignSelf: 'flex-start',
        marginTop: proportionalVerticalScale(24),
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
    appRowImage: {
        width: proportionalScale(96),
        height: proportionalScale(96),
    },
    appRowImage2: {
        width: proportionalScale(70),
        height: proportionalScale(70),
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
})

const UnbindGoogleVerification = () => {
    const { t, i18n } = useTranslation()
    const navigation = useNavigation()
    const route = useRoute()
    const insets = useSafeAreaInsets()
    const dispatch = useDispatch()
    const refreshUserProfile = useRefreshUserProfile()
    const { userInfo } = useSelector((state) => state.user)
    const toast = useToast()
    const { copyToClipboard } = useCopyText()
    const [step, setStep] = useState(route.params?.step ?? 1)
    const [codeLoading, setCodeLoading] = useState(false)
    const [countdown, setCountdown] = useState(0)
    const [firstMAC, setFirstMAC] = useState(false)
    const [noticeOpen, setNoticeOpen] = useState(false)
    const [mode, setMode] = useState(route.params?.mode ?? 'replace')
    const [googleSecret, setGoogleSecret] = useState(route.params?.googleSecret ?? null)
    const [bindLoading, setBindLoading] = useState(false)
    const [MACCodeModal, setMACCodeModal] = useState(false)
    const timerRef = useRef(null)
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

    const fetchLatestUserInfo = async () => {
        try {
            await refreshUserProfile()
        } catch (error) {
            console.error('获取用户信息失败:', error)
        }
    }

    const setup2FAHandler = async ({ googlecode }) => {
        if (bindLoading) return
        try {
            setBindLoading(true)
            const response = await replace2FA({
                '2fa_code': googlecode,
                type: '',
            })
            if (getResponseCode(response) === 0) {
                await fetchLatestUserInfo()
                recordAccountActivity(ActivityType.REBIND_2FA)
                // showToast(t_local.stonks_authenticator_app_change_success, 'success')
                // navigation.goBack()
                navigateToUserCenterSecurityTab(navigation, {
                    successToast: t_local.stonks_authenticator_app_change_success,
                })
            } else {
                showToast(getResponseMsg(response) || t('change_email_error_send_failed'))
            }
        } catch (error) {
            console.error('操作失败:', error)
            showToast(t('change_email_error_send_failed'))
        } finally {
            setBindLoading(false)
        }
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

    const titleTitle = useMemo(() => {
        if (step === 1) return t_local.stonks_authenticator_app
        if (step === 2) return t_local.security_verification
        return t_local.stonks_authenticator_app_change
    }, [step, t_local])

    const replaceVerificationHandler = () => {
        setMode('replace')
        setNoticeOpen(true)
    }

    const UnbindVerificationHandler = () => {
        setMode('unbind')
        setNoticeOpen(true)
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

    const verification2FA = async ({ code, googlecode }) => {
        if (bindLoading) return
        try {
            setBindLoading(true)
            if (mode === 'replace') {
                const response = await setup2FA({
                    '2fa_code': googlecode,
                    email_code: code,
                    type: 'rebind',
                })
                if (getResponseCode(response) === 0 && response?.data) {
                    setGoogleSecret(response.data)
                    setValue('googlecode', '', { shouldDirty: false })
                    setStep(3)
                } else {
                    showToast(getResponseMsg(response) || t('change_email_error_send_failed'))
                }
            } else {
                const response = await unbind2FA({
                    '2fa_code': googlecode,
                    email_code: code,
                })
                if (getResponseCode(response) === 0) {
                    if (response?.data) {
                        dispatch(setUserInfo({ ...userInfo, ...response.data }))
                    }
                    await fetchLatestUserInfo()
                    recordAccountActivity(ActivityType.UNBIND_2FA)
                    showToast(t_local.stonks_authenticator_app_unbind_success, 'success')
                    navigation.goBack()
                } else {
                    showToast(getResponseMsg(response) || t('change_email_error_send_failed'))
                }
            }
        } catch (error) {
            console.error('操作失败2fa', error)
            showToast(t('change_email_error_send_failed'))
        } finally {
            setBindLoading(false)
        }
    }

    useLayoutEffect(() => {
        navigation.setOptions({
            title: titleTitle,
        })
    }, [navigation, titleTitle])

    useEffect(() => {
        if (route.params?.step) {
            setStep(route.params.step)
        }
        if (route.params?.googleSecret) {
            setGoogleSecret(route.params.googleSecret)
        }
        if (route.params?.mode) {
            setMode(route.params.mode)
        }
    }, [route.params?.step, route.params?.googleSecret, route.params?.mode])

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
                    <View>
                        <HStack className="items-center justify-center gap-3 mt-6">
                            <Image
                                source={google_bind_authentication}
                                style={styles.appRowImage}
                                contentFit="contain"
                            />
                            <Image
                                source={validator}
                                style={styles.appRowImage2}
                                contentFit="contain"
                            />
                        </HStack>

                        <AppText
                            className="text-[--color-text] text-center font-medium"
                            style={styles.paragraph}
                            fontFamily="medium"
                        >
                            {t_local.google_2fa_protection_tip}
                        </AppText>

                        <Pressable className="mt-10" onPress={replaceVerificationHandler}>
                            <HStack
                                className="items-center justify-between"
                                style={styles.optionRow}
                            >
                                <AppText
                                    className="text-[--color-text]"
                                    style={styles.sectionTitle}
                                    fontFamily="regular"
                                >
                                    {t_local.stonks_authenticator_app_change}
                                </AppText>
                                <Icon
                                    size={20}
                                    className="text-[--color-icon-weak]"
                                    icon="&#xe657;"
                                />
                            </HStack>
                        </Pressable>

                        <Pressable onPress={UnbindVerificationHandler}>
                            <HStack
                                className="items-center justify-between"
                                style={styles.optionRow}
                            >
                                <AppText
                                    className="text-[--color-text]"
                                    style={styles.sectionTitle}
                                    fontFamily="regular"
                                >
                                    {t_local.stonks_authenticator_app_unbind}
                                </AppText>
                                <Icon
                                    size={20}
                                    className="text-[--color-icon-weak]"
                                    icon="&#xe657;"
                                />
                            </HStack>
                        </Pressable>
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
                                    label={
                                        mode === 'replace'
                                            ? t_local.stonks_authenticator_app_old_code
                                            : t_local.stonks_authenticator_app_code
                                    }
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

                        <Pressable
                            style={styles.lostTipButton}
                            onPress={() =>
                                navigation.push('LostAuthenticatorVerification', { mode })
                            }
                        >
                            <DashedUnderlineText style={{ fontSize: proportionalFontScale(14) }}>
                                {t_local.stonks_authenticator_app_lost_tip}
                            </DashedUnderlineText>
                        </Pressable>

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

                {step === 3 ? (
                    <View>
                        <HStack
                            className="items-center gap-2 bg-[--color-border-header]"
                            style={styles.tipCard}
                        >
                            <Icon size={14} className="text-[--color-text]" icon="&#xe6b9;" />
                            <AlignAndroidText
                                className="text-[--color-text]"
                                style={styles.tipText}
                            >
                                {t_local.stonks_authenticator_app_change_withdraw_limit}
                            </AlignAndroidText>
                        </HStack>

                        <View style={styles.qrWrapper}>
                            <QRCode value={googleSecret?.qr_code || ''} size={150} level="M" />
                        </View>

                        <AppText
                            className="text-[--color-text]"
                            style={styles.paragraph}
                            fontFamily="regular"
                        >
                            {t_local.google_replace_notice_1}
                        </AppText>
                        <AppText
                            className="text-[--color-text]"
                            style={styles.paragraph}
                            fontFamily="regular"
                        >
                            {t_local.stonks_authenticator_app_key_backup_tip}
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
                                    label={t_local.stonks_authenticator_app_new_code}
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
                            onPress={handleSubmit(setup2FAHandler)}
                        >
                            {t('stonks_next_step')}
                        </AppButton>
                    </View>
                ) : null}
            </KeyboardAwareScrollView>

            <Modal isOpen={noticeOpen} onClose={() => setNoticeOpen(false)} size="md">
                <ModalBackdrop />
                <ModalContent>
                    <ModalBody className="px-6">
                        <AppText
                            className="text-[--color-text] text-center text-[18px] font-medium"
                            style={styles.modalTitle}
                            fontFamily="medium"
                        >
                            {mode === 'replace'
                                ? t_local.google_replace_notice
                                : t_local.google_unbind_notice}
                        </AppText>
                        <AppText
                            className="text-[--color-text] mt-4"
                            style={styles.modalParagraph}
                            fontFamily="regular"
                        >
                            {t_local.google_unbind_tip}
                        </AppText>
                    </ModalBody>
                    <ModalFooter className="flex-row items-center justify-center h-14 border-t border-[--color-border-line]">
                        <Button
                            className="items-center justify-center w-full h-12 rounded-lg"
                            style={styles.modalButton}
                            onPress={() => {
                                setNoticeOpen(false)
                                setStep(2)
                            }}
                        >
                            <ButtonText
                                className="text-[--color-text]"
                                style={styles.modalButtonText}
                            >
                                {t('login_not_code_affirm')}
                            </ButtonText>
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>

            <CodePromptModal isOpen={MACCodeModal} onClose={() => setMACCodeModal(false)} />
        </View>
    )
}
export default UnbindGoogleVerification
