import React, { useState } from 'react'
import {
    View,
    Pressable,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Controller, useForm } from 'react-hook-form'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import FormInput from '@/components/FormInput'
import Icon from '@/components/Icon'
import LoginBack from '@/assets/icon/LoginBack'
import { HStack } from '@/components/ui'
import { useToast } from '@/hooks/useToast.jsx'
import { resetLoginPasswordAPI } from '@/api/auth'
import { md5Password } from '@/utils/crypto'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const PASSWORD_RE = /^(?=.*[a-z])(?=.*\d)[A-Za-z\d!@#$%^&*()_\-+=<>?{}[\]~]{8,16}$/

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
    },
    nav: {
        paddingHorizontal: proportionalScale(20),
        paddingTop: proportionalVerticalScale(16),
        minHeight: proportionalVerticalScale(44),
    },
    tipBanner: {
        marginTop: proportionalVerticalScale(8),
        borderRadius: proportionalScale(12),
        paddingHorizontal: proportionalScale(12),
        columnGap: proportionalScale(4),
        marginHorizontal: proportionalScale(20),
        paddingVertical: proportionalVerticalScale(12),
    },
    tipText: {
        flex: 1,
        flexShrink: 1,
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalVerticalScale(18),
    },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: proportionalScale(20),
        paddingBottom: proportionalVerticalScale(24),
    },
    title: {
        marginTop: proportionalVerticalScale(24),
        fontSize: proportionalFontScale(22),
        lineHeight: proportionalVerticalScale(32),
    },
    formSection: {
        marginTop: proportionalVerticalScale(24),
        gap: proportionalVerticalScale(20),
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
    rules: {
        marginTop: proportionalVerticalScale(12),
        gap: proportionalVerticalScale(8),
    },
    ruleText: {
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalVerticalScale(18),
    },
    actionButton: {
        marginTop: proportionalVerticalScale(32),
        height: proportionalVerticalScale(44),
        borderRadius: proportionalScale(22),
    },
    actionButtonText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(22),
    },
})

const ForgotPasswordReset = () => {
    const navigation = useNavigation()
    const route = useRoute()
    const { t } = useTranslation()
    const toast = useToast()

    const email = (route?.params?.email || '').replace(/\s+/g, '')
    const code = (route?.params?.code || '').replace(/\s+/g, '')

    const [loading, setLoading] = useState(false)
    const [passwordVisible, setPasswordVisible] = useState(false)
    const [password2Visible, setPassword2Visible] = useState(false)

    const {
        control,
        getValues,
        trigger,
        formState: { errors },
    } = useForm({
        defaultValues: {
            password: '',
            password2: '',
        },
        mode: 'onChange',
    })

    const goBack = () => {
        if (navigation.canGoBack()) {
            navigation.goBack()
            return
        }
        navigation.navigate('ForgotPasswordVerify', { email })
    }

    const handleSubmit = async () => {
        if (loading) return
        if (!email || !code) {
            toast.show({
                message: t('login_failed'),
                type: 'error',
            })
            return
        }

        const ok = await trigger(['password', 'password2'])
        if (!ok) return

        try {
            setLoading(true)
            Keyboard.dismiss()
            const values = getValues()
            const encryptedPwdNew = await md5Password(values.password || '')
            const encryptedPwdNew2 = await md5Password(values.password2 || '')

            const res = await resetLoginPasswordAPI({
                email,
                new_pwd: encryptedPwdNew,
                confirm_pwd: encryptedPwdNew2,
                email_code: code,
            })

            if (res?.extra?.code === 0) {
                navigation.reset({
                    index: 1,
                    routes: [{ name: 'Login' }, { name: 'ForgotPasswordSuccess' }],
                })
                return
            }

            toast.show({
                message: res?.extra?.msg || t('forgot_password_reset_failed'),
                type: 'error',
            })
        } catch (error) {
            console.error('[ ForgotPasswordReset handleSubmit ]', error)
            toast.show({
                message: t('forgot_password_reset_failed'),
                type: 'error',
            })
        } finally {
            setLoading(false)
        }
    }

    return (
        <SafeAreaView
            edges={['top', 'bottom']}
            className="flex-1 bg-[--bg-color]"
            style={styles.safeArea}
        >
            <HStack className="items-center w-full" style={styles.nav}>
                <Pressable onPress={goBack}>
                    <LoginBack size={proportionalScale(26)} />
                </Pressable>
            </HStack>

            <HStack
                className="items-center bg-[--background-color-bg-tip]"
                style={styles.tipBanner}
            >
                <Icon
                    size={proportionalScale(14)}
                    className="text-[--color-text-perpetual]"
                    icon="&#xe66f;"
                />
                <AppText
                    className="text-[--color-text-perpetual]"
                    style={styles.tipText}
                    fontFamily="regular"
                >
                    {t('forgot_password_withdraw_limit')}
                </AppText>
            </HStack>

            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={styles.scrollContent}
                >
                    <AppText
                        className="text-[--color-text]"
                        style={styles.title}
                        fontFamily="medium"
                    >
                        {t('forgot_password_reset_title')}
                    </AppText>

                    <View style={styles.formSection}>
                        <View>
                            <Controller
                                control={control}
                                name="password"
                                rules={{
                                    validate: (value) =>
                                        PASSWORD_RE.test(value || '') ||
                                        t('forgot_password_password_rule'),
                                }}
                                render={({ field: { onChange, onBlur, value } }) => (
                                    <FormInput
                                        label={t('forgot_password_new_password')}
                                        value={value ?? ''}
                                        onChangeText={onChange}
                                        onBlur={onBlur}
                                        placeholder={t('switch_account_enter_password')}
                                        secureTextEntry={!passwordVisible}
                                        autoCapitalize="none"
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
                                        onPressRightIcon={() => setPasswordVisible((prev) => !prev)}
                                        labelStyle={styles.label}
                                        inputWrapperStyle={styles.inputWrapper}
                                        inputStyle={styles.inputText}
                                        errorStyle={styles.errorText}
                                    />
                                )}
                            />

                            <View style={styles.rules}>
                                <AppText
                                    className="text-[--color-text-weak]"
                                    style={styles.ruleText}
                                    fontFamily="regular"
                                >
                                    {`• ${t('forgot_password_rule_length')}`}
                                </AppText>
                                <AppText
                                    className="text-[--color-text-weak]"
                                    style={styles.ruleText}
                                    fontFamily="regular"
                                >
                                    {`• ${t('forgot_password_rule_lowercase')}`}
                                </AppText>
                                <AppText
                                    className="text-[--color-text-weak]"
                                    style={styles.ruleText}
                                    fontFamily="regular"
                                >
                                    {`• ${t('forgot_password_rule_number')}`}
                                </AppText>
                            </View>
                        </View>

                        <Controller
                            control={control}
                            name="password2"
                            rules={{
                                validate: (value) => {
                                    if (!value) return t('forgot_password_confirm_required')
                                    return (
                                        value === getValues('password') ||
                                        t('forgot_password_password_mismatch')
                                    )
                                },
                            }}
                            render={({ field: { onChange, onBlur, value } }) => (
                                <FormInput
                                    label={t('forgot_password_confirm_password')}
                                    value={value ?? ''}
                                    onChangeText={onChange}
                                    onBlur={onBlur}
                                    placeholder={t('forgot_password_confirm_password')}
                                    secureTextEntry={!password2Visible}
                                    autoCapitalize="none"
                                    error={
                                        errors.password2?.message
                                            ? String(errors.password2.message)
                                            : undefined
                                    }
                                    rightIcon={
                                        password2Visible ? (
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
                                    onPressRightIcon={() => setPassword2Visible((prev) => !prev)}
                                    labelStyle={styles.label}
                                    inputWrapperStyle={styles.inputWrapper}
                                    inputStyle={styles.inputText}
                                    errorStyle={styles.errorText}
                                />
                            )}
                        />
                    </View>

                    <AppButton
                        type="contrast"
                        onPress={handleSubmit}
                        loading={loading}
                        style={styles.actionButton}
                        textStyle={styles.actionButtonText}
                    >
                        {t('forgot_password_submit')}
                    </AppButton>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}

export default ForgotPasswordReset
