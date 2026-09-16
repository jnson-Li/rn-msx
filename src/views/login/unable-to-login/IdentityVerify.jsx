import React, { useMemo, useState } from 'react'
import {
    View,
    Pressable,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Controller, useForm } from 'react-hook-form'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import * as Clipboard from 'expo-clipboard'
import { get as getPasskey, isSupported as isPasskeySupported } from 'react-native-passkeys'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import FormInput from '@/components/FormInput'
import Icon from '@/components/Icon'
import LoginBack from '@/assets/icon/LoginBack'
import PasskeyVerifyFaceIcon from '@/assets/icon/forgot-password/PasskeyVerifyFaceIcon'
import PasskeyVerifiedIcon from '@/assets/icon/forgot-password/PasskeyVerifiedIcon'
import { HStack } from '@/components/ui'
import { useToast } from '@/hooks/useToast.jsx'
import { loginBegin } from '@/api/pass-key'
import { verifyEmailChange } from '@/api/email-unavailable'
import { md5Password } from '@/utils/crypto'
import { isAndroidPasskeySupported, isPasskeyUserCancelled } from '@/utils/passkeySupport'
import { ENABLE_VERIFY_METHOD_SWITCH, VerifyMethod } from './constants'
import VerifyMethodSheet from './VerifyMethodSheet'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const withTimeout = (promise, ms, message) =>
    Promise.race([
        promise,
        new Promise((_, reject) => setTimeout(() => reject(new Error(message)), ms)),
    ])

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        paddingHorizontal: proportionalScale(20),
        paddingTop: proportionalVerticalScale(16),
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: proportionalVerticalScale(40),
    },
    title: {
        fontSize: proportionalFontScale(22),
        lineHeight: proportionalVerticalScale(32),
        marginTop: proportionalVerticalScale(24),
    },
    subtitle: {
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalVerticalScale(17),
        marginTop: proportionalVerticalScale(4),
    },
    accountCard: {
        marginTop: proportionalVerticalScale(12),
        borderRadius: proportionalScale(12),
        paddingHorizontal: proportionalScale(16),
        paddingVertical: proportionalVerticalScale(12),
        minHeight: proportionalVerticalScale(62),
        justifyContent: 'center',
    },
    accountLabel: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalVerticalScale(17),
    },
    accountValue: {
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalVerticalScale(17),
        marginTop: proportionalVerticalScale(4),
    },
    formSection: {
        marginTop: proportionalVerticalScale(24),
        gap: proportionalVerticalScale(20),
    },
    label: {
        fontSize: proportionalFontScale(14),
    },
    inputWrapper: {
        height: proportionalVerticalScale(48),
    },
    inputText: {
        fontSize: proportionalFontScale(14),
    },
    errorText: {
        fontSize: proportionalFontScale(12),
    },
    hint: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalVerticalScale(17),
        marginTop: proportionalVerticalScale(8),
    },
    actionButton: {
        height: proportionalVerticalScale(44),
        borderRadius: proportionalScale(22),
        marginTop: proportionalVerticalScale(12),
    },
    actionButtonText: {
        fontSize: proportionalFontScale(16),
    },
    switchLink: {
        marginTop: proportionalVerticalScale(24),
        alignItems: 'center',
    },
    switchText: {
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalVerticalScale(17),
    },
    passkeyBox: {
        borderRadius: proportionalScale(12),
        paddingHorizontal: proportionalScale(16),
        paddingVertical: proportionalVerticalScale(16),
        minHeight: proportionalVerticalScale(48),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: proportionalScale(6),
    },
})

const maskVerifyEmail = (value) => {
    if (!value || typeof value !== 'string') return ''
    const [name, domain] = value.split('@')
    if (!name || !domain) return value
    return `${name.slice(0, Math.min(3, name.length))}***@${domain}`
}

const IdentityVerify = () => {
    const navigation = useNavigation()
    const route = useRoute()
    const { t } = useTranslation()
    const toast = useToast()

    const email = (route?.params?.email || '').replace(/\s+/g, '')
    const [method, setMethod] = useState(
        ENABLE_VERIFY_METHOD_SWITCH
            ? route?.params?.method || VerifyMethod.PASSWORD_GA
            : VerifyMethod.PASSWORD_GA,
    )
    const [sheetOpen, setSheetOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [passkeyLoading, setPasskeyLoading] = useState(false)
    const [passkeyVerified, setPasskeyVerified] = useState(false)
    const [passkeyAssertion, setPasskeyAssertion] = useState(null)
    const [passwordVisible, setPasswordVisible] = useState(false)

    const needsPassword =
        method === VerifyMethod.PASSWORD_GA || method === VerifyMethod.PASSWORD_PASSKEY
    const needsGa = method === VerifyMethod.PASSWORD_GA || method === VerifyMethod.GA_PASSKEY
    const needsPasskey =
        method === VerifyMethod.PASSWORD_PASSKEY || method === VerifyMethod.GA_PASSKEY

    const {
        control,
        getValues,
        setValue,
        trigger,
        watch,
        formState: { errors },
    } = useForm({
        defaultValues: {
            password: '',
            googlecode: '',
        },
        mode: 'onChange',
    })

    const password = watch('password')
    const googlecode = watch('googlecode')
    const canSubmit = (password || '').trim().length >= 6 && /^\d{6}$/.test(googlecode || '')

    const goBack = () => {
        if (navigation.canGoBack()) {
            navigation.goBack()
            return
        }
        navigation.navigate('EmailUnavailableConfirm')
    }

    const handleMethodSelect = (nextMethod) => {
        setMethod(nextMethod)
        setPasskeyVerified(false)
        setPasskeyAssertion(null)
        setValue('password', '')
        setValue('googlecode', '')
    }

    const handlePasteGa = async () => {
        try {
            const clipboardText = await Clipboard.getStringAsync()
            const normalizedText = (clipboardText || '').replace(/\s+/g, '').slice(0, 6)
            setValue('googlecode', normalizedText, {
                shouldValidate: true,
                shouldDirty: true,
            })
            await trigger('googlecode')
        } catch (error) {
            console.error('[ handlePasteGa ]', error)
        }
    }

    const handleVerifyPasskey = async () => {
        if (passkeyLoading || !email) return

        try {
            if (!isPasskeySupported()) {
                navigation.navigate('PassKeyUnsupported')
                return
            }
            if (Platform.OS === 'android') {
                const supported = await isAndroidPasskeySupported()
                if (!supported) {
                    navigation.navigate('PassKeyUnsupported')
                    return
                }
            }

            setPasskeyLoading(true)
            Keyboard.dismiss()

            // TODO(api): recovery-specific passkey challenge may differ from loginBegin
            const beginRes = await withTimeout(loginBegin({ email }), 20000, 'PasskeyTimeout')
            if (beginRes?.extra?.code !== 0) {
                toast.show({ message: t('passkey_create_fail'), type: 'error' })
                return
            }

            let assertion
            try {
                const publicKey = beginRes.data?.publicKey ?? beginRes.data
                assertion = await withTimeout(getPasskey(publicKey), 45000, 'PasskeyTimeout')
                if (!assertion) return
            } catch (error) {
                if (isPasskeyUserCancelled(error) || error?.message === 'UserCancelled') return
                if (error?.code === 'ERR_BIOMETRIC') {
                    toast.show({ message: t('passkey_biometric_required'), type: 'error' })
                    return
                }
                toast.show({ message: t('passkey_create_fail'), type: 'error' })
                return
            }

            setPasskeyAssertion({
                id: assertion.id,
                rawId: assertion.rawId,
                type: assertion.type || 'public-key',
                response: {
                    authenticatorData: assertion.response.authenticatorData,
                    clientDataJSON: assertion.response.clientDataJSON,
                    signature: assertion.response.signature,
                    userHandle: assertion.response.userHandle,
                },
            })
            setPasskeyVerified(true)
            toast.show({ message: t('unable_login_passkey_verified'), type: 'success' })
        } catch (error) {
            if (error?.message === 'UserCancelled' || error?.message === 'PasskeyTimeout') return
            toast.show({ message: t('passkey_create_fail'), type: 'error' })
        } finally {
            setPasskeyLoading(false)
        }
    }

    const handleSubmit = async () => {
        if (loading) return

        // This release only supports password + GA (valid_type=1). Passkey paths are gated off.
        const fields = []
        if (needsPassword) fields.push('password')
        if (needsGa) fields.push('googlecode')
        const ok = fields.length ? await trigger(fields) : true
        if (!ok) return
        if (needsPasskey && !passkeyVerified) {
            toast.show({ message: t('unable_login_verify_passkey'), type: 'error' })
            return
        }

        try {
            setLoading(true)
            Keyboard.dismiss()
            const values = getValues()
            const encryptedPwd = await md5Password(values.password || '')

            const res = await verifyEmailChange(
                {
                    email,
                    Password: encryptedPwd,
                    googleCode: values.googlecode || '',
                },
                { validType: 1 },
            )

            if (res?.extra?.code !== 0) {
                toast.show({
                    message: res?.extra?.msg || t('login_failed'),
                    type: 'error',
                })
                return
            }

            const token = res?.data?.token
            if (!token) {
                toast.show({ message: t('login_failed'), type: 'error' })
                return
            }

            navigation.push('EmailUnavailableSetEmail', {
                email,
                changeEmailToken: token,
                expiresAt: res?.data?.expiresAt,
            })
        } catch (error) {
            console.error('[ IdentityVerify submit ]', error)
            toast.show({ message: error?.message || t('login_failed'), type: 'error' })
        } finally {
            setLoading(false)
        }
    }

    const methodTitle = useMemo(() => t('unable_login_identity_verify_title'), [t])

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
                        <HStack className="items-center w-full">
                            <Pressable onPress={goBack}>
                                <LoginBack size={proportionalScale(26)} />
                            </Pressable>
                        </HStack>

                        <AppText
                            className="text-[--color-text]"
                            style={styles.title}
                            fontFamily="medium"
                        >
                            {methodTitle}
                        </AppText>
                        <AppText
                            className="text-[--color-text-weak]"
                            style={styles.subtitle}
                            fontFamily="regular"
                        >
                            {t('unable_login_identity_verify_desc')}
                        </AppText>

                        <View
                            className="bg-[--color-background-primary50]"
                            style={styles.accountCard}
                        >
                            <AppText
                                className="text-[--color-text-weak]"
                                style={styles.accountLabel}
                                fontFamily="regular"
                            >
                                {t('unable_login_verify_account')}
                            </AppText>
                            <AppText
                                className="text-[--color-text]"
                                style={styles.accountValue}
                                fontFamily="regular"
                            >
                                {maskVerifyEmail(email)}
                            </AppText>
                        </View>

                        <View style={styles.formSection}>
                            {needsPassword ? (
                                <Controller
                                    control={control}
                                    name="password"
                                    rules={{
                                        validate: (value) =>
                                            (value || '').trim().length >= 6 ||
                                            t('unable_login_enter_password'),
                                    }}
                                    render={({ field: { onChange, onBlur, value } }) => (
                                        <FormInput
                                            label={t('unable_login_account_password')}
                                            value={value ?? ''}
                                            onBlur={onBlur}
                                            onChangeText={onChange}
                                            placeholder={t('unable_login_enter_password')}
                                            secureTextEntry={!passwordVisible}
                                            error={
                                                errors.password?.message
                                                    ? String(errors.password.message)
                                                    : undefined
                                            }
                                            rightIcon={
                                                passwordVisible ? (
                                                    <Icon
                                                        size={proportionalScale(16)}
                                                        className="text-[--color-icon-subtle]"
                                                        icon="&#xe6b7;"
                                                    />
                                                ) : (
                                                    <Icon
                                                        size={proportionalScale(16)}
                                                        className="text-[--color-icon-subtle]"
                                                        icon="&#xe6b6;"
                                                    />
                                                )
                                            }
                                            onPressRightIcon={() =>
                                                setPasswordVisible((prev) => !prev)
                                            }
                                            labelStyle={styles.label}
                                            inputWrapperStyle={styles.inputWrapper}
                                            inputStyle={styles.inputText}
                                            errorStyle={styles.errorText}
                                        />
                                    )}
                                />
                            ) : null}

                            {needsGa ? (
                                <View>
                                    <Controller
                                        control={control}
                                        name="googlecode"
                                        rules={{
                                            validate: (value) =>
                                                /^\d{6}$/.test(value || '') ||
                                                t('login_code_check'),
                                        }}
                                        render={({ field: { onChange, onBlur, value } }) => (
                                            <FormInput
                                                label={t('unable_login_authenticator')}
                                                value={value ?? ''}
                                                onBlur={onBlur}
                                                onChangeText={(text) =>
                                                    onChange(text.replace(/\D/g, '').slice(0, 6))
                                                }
                                                placeholder={t('unable_login_enter_ga_code')}
                                                keyboardType="number-pad"
                                                maxLength={6}
                                                error={
                                                    errors.googlecode?.message
                                                        ? String(errors.googlecode.message)
                                                        : undefined
                                                }
                                                rightIcon={
                                                    <Pressable onPress={handlePasteGa}>
                                                        <AppText
                                                            className="text-[12px] text-[--color-text-green-deep]"
                                                            fontFamily="medium"
                                                        >
                                                            {t(
                                                                'passkey_security_verification_paste',
                                                            )}
                                                        </AppText>
                                                    </Pressable>
                                                }
                                                labelStyle={styles.label}
                                                inputWrapperStyle={styles.inputWrapper}
                                                inputStyle={styles.inputText}
                                                errorStyle={styles.errorText}
                                            />
                                        )}
                                    />
                                    <AppText
                                        className="text-[--color-text-weak]"
                                        style={styles.hint}
                                        fontFamily="regular"
                                    >
                                        {t('unable_login_authenticator_hint')}
                                    </AppText>
                                </View>
                            ) : null}

                            {needsPasskey ? (
                                <View>
                                    <AppText
                                        className="text-[--color-text] mb-2"
                                        style={styles.label}
                                        fontFamily="medium"
                                    >
                                        {t('unable_login_passkey')}
                                    </AppText>
                                    <Pressable
                                        onPress={handleVerifyPasskey}
                                        disabled={passkeyLoading || passkeyVerified}
                                        className="border border-[--color-border-line] bg-[--color-background-primary50]"
                                        style={styles.passkeyBox}
                                    >
                                        {passkeyVerified ? (
                                            <PasskeyVerifiedIcon size={proportionalScale(16)} />
                                        ) : passkeyLoading ? (
                                            <ActivityIndicator size="small" />
                                        ) : (
                                            <PasskeyVerifyFaceIcon size={proportionalScale(20)} />
                                        )}
                                        <AppText
                                            className="text-[--color-text]"
                                            fontFamily="medium"
                                        >
                                            {passkeyVerified
                                                ? t('unable_login_passkey_verified')
                                                : t('unable_login_verify_passkey')}
                                        </AppText>
                                    </Pressable>
                                </View>
                            ) : null}

                            <AppButton
                                onPress={handleSubmit}
                                loading={loading}
                                disabled={!canSubmit}
                                type="contrast"
                                style={styles.actionButton}
                                textStyle={styles.actionButtonText}
                            >
                                {t('unable_login_next')}
                            </AppButton>

                            {ENABLE_VERIFY_METHOD_SWITCH ? (
                                <Pressable
                                    style={styles.switchLink}
                                    onPress={() => setSheetOpen(true)}
                                >
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.switchText}
                                        fontFamily="regular"
                                    >
                                        {t('unable_login_switch_verify_method')}
                                    </AppText>
                                </Pressable>
                            ) : null}
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>

            {ENABLE_VERIFY_METHOD_SWITCH ? (
                <VerifyMethodSheet
                    isOpen={sheetOpen}
                    selectedMethod={method}
                    onClose={() => setSheetOpen(false)}
                    onSelect={handleMethodSelect}
                />
            ) : null}
        </SafeAreaView>
    )
}

export default IdentityVerify
