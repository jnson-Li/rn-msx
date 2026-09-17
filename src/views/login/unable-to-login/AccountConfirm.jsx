import React, { useEffect, useState } from 'react'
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
import { showCustomerService } from '@/utils/intercom'
import { getUserType } from '@/api/auth'
import { canChangeEmail } from '@/api/email-unavailable'
import { ConfirmOutcome, mapCanChangeResponse } from './confirmOutcome'
import UnableSelfServeModal from './UnableSelfServeModal'
import { VerifyMethod } from './constants'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/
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
    safeArea: {
        flex: 1,
        paddingHorizontal: proportionalScale(20),
        paddingTop: proportionalVerticalScale(16),
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: proportionalVerticalScale(24),
    },
    navTitle: {
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalVerticalScale(25),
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
    formSection: {
        marginTop: proportionalVerticalScale(32),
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
    suggestionList: {
        marginTop: proportionalVerticalScale(8),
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
    actionButton: {
        height: proportionalVerticalScale(44),
        borderRadius: proportionalScale(22),
        marginTop: proportionalVerticalScale(32),
    },
    actionButtonText: {
        fontSize: proportionalFontScale(16),
    },
})

const AccountConfirm = () => {
    const navigation = useNavigation()
    const route = useRoute()
    const { t } = useTranslation()
    const toast = useToast()
    const [loading, setLoading] = useState(false)
    const [modalOutcome, setModalOutcome] = useState(null)
    const [showSuggestions, setShowSuggestions] = useState(false)
    const [suggestions, setSuggestions] = useState([])
    const [isFocused, setIsFocused] = useState(false)

    const {
        control,
        getValues,
        setValue,
        trigger,
        watch,
        clearErrors,
        formState: { errors },
    } = useForm({
        defaultValues: {
            email: (route?.params?.email || '').replace(/\s+/g, ''),
        },
        mode: 'onChange',
    })

    const email = watch('email')

    useEffect(() => {
        const routeEmail = (route?.params?.email || '').replace(/\s+/g, '')
        if (routeEmail) {
            setValue('email', routeEmail, { shouldValidate: true })
        }
    }, [route?.params?.email, setValue])

    const goBack = () => {
        if (navigation.canGoBack()) {
            navigation.goBack()
            return
        }
        navigation.navigate('UnableToLogin')
    }

    const handleClearEmail = () => {
        setValue('email', '', { shouldValidate: true })
        clearErrors('email')
        setSuggestions([])
        setShowSuggestions(false)
    }

    const handleEmailChange = (text, onChange) => {
        const normalizedText = (text || '').replace(/\s+/g, '')
        onChange(normalizedText)

        if (!normalizedText) {
            setSuggestions([])
            setShowSuggestions(false)
            clearErrors('email')
            return
        }

        const atIndex = normalizedText.indexOf('@')
        if (atIndex === -1) {
            setSuggestions(DOMAINS.map((domain) => normalizedText + domain))
            setShowSuggestions(normalizedText.length > 0)
            return
        }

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

    const handleSuggestionPress = async (item) => {
        setValue('email', item, { shouldValidate: true, shouldDirty: true })
        setShowSuggestions(false)
        await trigger('email')
    }

    const handleNext = async () => {
        const ok = await trigger('email')
        if (!ok || loading) return

        try {
            setLoading(true)
            Keyboard.dismiss()
            const normalizedEmail = (getValues('email') || '').replace(/\s+/g, '')

            const userTypeRes = await getUserType({ email: normalizedEmail })
            if (userTypeRes?.extra?.code !== 0) {
                toast.show({
                    message: userTypeRes?.extra?.msg || t('login_failed'),
                    type: 'error',
                })
                return
            }
            if (!userTypeRes?.data?.exists) {
                toast.show({
                    message: t('unable_login_email_not_registered'),
                    type: 'error',
                })
                return
            }

            const res = await canChangeEmail({ email: normalizedEmail })
            const { outcome, msg } = mapCanChangeResponse(res)

            if (
                outcome === ConfirmOutcome.NO_GA_OR_PASSKEY ||
                outcome === ConfirmOutcome.DISTRIBUTOR
            ) {
                setModalOutcome(outcome)
                return
            }

            if (outcome === ConfirmOutcome.COOLDOWN) {
                toast.show({
                    message: t('unable_login_change_within_24h'),
                    type: 'error',
                })
                return
            }

            if (outcome === ConfirmOutcome.ERROR) {
                toast.show({
                    message: msg || t('login_failed'),
                    type: 'error',
                })
                return
            }

            navigation.push('EmailUnavailableVerify', {
                email: normalizedEmail,
                method: VerifyMethod.PASSWORD_GA,
            })
        } catch (error) {
            console.error('[ AccountConfirm handleNext ]', error)
            toast.show({
                message: error?.message || t('login_failed'),
                type: 'error',
            })
        } finally {
            setLoading(false)
        }
    }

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
                        <HStack className="items-center justify-between w-full">
                            <Pressable onPress={goBack}>
                                <LoginBack size={proportionalScale(26)} />
                            </Pressable>
                            <AppText
                                className="text-[--color-text]"
                                style={styles.navTitle}
                                fontFamily="medium"
                            >
                                {t('unable_login_email_unavailable_title')}
                            </AppText>
                            <View style={{ width: proportionalScale(26) }} />
                        </HStack>

                        <AppText
                            className="text-[--color-text]"
                            style={styles.title}
                            fontFamily="medium"
                        >
                            {t('unable_login_account_confirm_title')}
                        </AppText>
                        <AppText
                            className="text-[--color-text-weak]"
                            style={styles.subtitle}
                            fontFamily="regular"
                        >
                            {t('unable_login_account_confirm_desc')}
                        </AppText>

                        <View style={styles.formSection}>
                            <Controller
                                control={control}
                                name="email"
                                rules={{
                                    validate: (value) =>
                                        EMAIL_RE.test(value || '') ||
                                        t('switch_account_invalid_email'),
                                }}
                                render={({ field: { onChange, onBlur, value } }) => (
                                    <FormInput
                                        label={t('unable_login_original_email')}
                                        value={value ?? ''}
                                        onFocus={() => setIsFocused(true)}
                                        onBlur={() => {
                                            setIsFocused(false)
                                            onBlur()
                                        }}
                                        onChangeText={(text) => handleEmailChange(text, onChange)}
                                        placeholder={t('unable_login_original_email_placeholder')}
                                        autoCapitalize="none"
                                        keyboardType="email-address"
                                        error={
                                            errors.email?.message
                                                ? String(errors.email.message)
                                                : undefined
                                        }
                                        rightIcon={
                                            email ? (
                                                <Icon
                                                    size={proportionalScale(16)}
                                                    className="text-[--color-icon-subtle]"
                                                    icon="&#xe6b8;"
                                                />
                                            ) : null
                                        }
                                        onPressRightIcon={email ? handleClearEmail : undefined}
                                        labelStyle={styles.label}
                                        inputWrapperStyle={styles.inputWrapper}
                                        inputStyle={styles.inputText}
                                        errorStyle={styles.errorText}
                                    />
                                )}
                            />

                            {isFocused && showSuggestions && suggestions.length > 0 ? (
                                <View
                                    className="w-full rounded-xl bg-[--color-background-primary50]"
                                    style={styles.suggestionList}
                                >
                                    {suggestions.map((item) => (
                                        <Pressable
                                            key={item}
                                            className="w-full"
                                            style={styles.suggestionItem}
                                            onPress={() => handleSuggestionPress(item)}
                                        >
                                            <AppText
                                                className="text-[--color-text]"
                                                style={styles.suggestionText}
                                                fontFamily="regular"
                                                useFontForAllLanguages
                                            >
                                                {item}
                                            </AppText>
                                        </Pressable>
                                    ))}
                                </View>
                            ) : null}

                            <AppButton
                                onPress={handleNext}
                                loading={loading}
                                disabled={!EMAIL_RE.test(email || '')}
                                type="contrast"
                                style={styles.actionButton}
                                textStyle={styles.actionButtonText}
                            >
                                {t('unable_login_next')}
                            </AppButton>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>

            <UnableSelfServeModal
                isOpen={!!modalOutcome}
                outcome={modalOutcome}
                onClose={() => setModalOutcome(null)}
                onContactSupport={() => {
                    setModalOutcome(null)
                    showCustomerService()
                }}
            />
        </SafeAreaView>
    )
}

export default AccountConfirm
