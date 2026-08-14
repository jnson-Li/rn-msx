import React, { useCallback, useLayoutEffect, useState } from 'react'
import { ActivityIndicator, Keyboard, Modal, Pressable, StyleSheet, View } from 'react-native'
import { useDispatch, useSelector } from 'react-redux'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useTranslation } from 'react-i18next'
import { useFocusEffect } from '@react-navigation/native'
import { Spinner } from '@/components/ui/spinner'

import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import FormInput from '@/components/FormInput'
import EmailIcon from '@/assets/icon/EmailIcon'
import LockIcon from '@/assets/icon/LockIcon'
import Icon from '@/components/Icon'
import BackuconV2 from '@/assets/icon/BackuconV2'
import SavedAccountAvatar from './components/SavedAccountAvatar'
import { appStore, persistor, resetAppSession } from '@/store'
import { setIsLoggedIn, setToken, setUserInfo, setUserType } from '@/store/slices/userslices'
import { getAccountDisplayName, getSavedAccount } from '@/utils/accountStorage'
import { verifyLocalPassword } from '@/utils/passwordVerifier'
import { syncToken } from '@/views/webview/sync'
import { getUserProfile, getUserType } from '@/api/auth'
import { useToast } from '@/hooks/useToast'
import { clearServiceToken } from '@/utils/intercom'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

export default function ReverifyAccount({ navigation, route }) {
    const dispatch = useDispatch()
    const toast = useToast()
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const [step, setStep] = useState(1)
    const [email, setEmail] = useState(route.params?.email || '')
    const [account, setAccount] = useState(null)
    const [password, setPassword] = useState('')
    const [passwordVisible, setPasswordVisible] = useState(false)
    const [emailError, setEmailError] = useState('')
    const [error, setError] = useState('')
    const [nextLoading, setNextLoading] = useState(false)
    const [verifying, setVerifying] = useState(false)
    const [switching, setSwitching] = useState(false)

    const handleBack = () => {
        if (step === 2) {
            setStep(1)
            setPassword('')
            setError('')
            return
        }
        navigation.goBack()
    }

    useLayoutEffect(() => {
        navigation.setOptions({
            title:
                step === 1
                    ? t('switch_account_add_step_title')
                    : t('switch_account_reverify_title'),
            headerLeft: () => (
                <Pressable onPress={handleBack} hitSlop={8}>
                    <BackuconV2 size={proportionalScale(24)} />
                </Pressable>
            ),
        })
    }, [navigation, step, t])

    useFocusEffect(
        useCallback(() => {
            if (step !== 2 || !email) return
            getSavedAccount(email).then((saved) => {
                if (saved) setAccount(saved)
            })
        }, [email, step]),
    )

    const handleNext = async () => {
        if (nextLoading) return

        const normalizedEmail = String(email || '')
            .replace(/\s+/g, '')
            .toLowerCase()
        if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(normalizedEmail)) {
            setEmailError(t('switch_account_invalid_email'))
            return
        }

        Keyboard.dismiss()
        setNextLoading(true)
        try {
            const saved = await getSavedAccount(normalizedEmail)
            if (!saved) {
                setEmailError(t('switch_account_not_on_device'))
                return
            }
            setEmail(normalizedEmail)
            setAccount(saved)
            setEmailError('')
            setStep(2)
        } finally {
            setNextLoading(false)
        }
    }

    const finishSwitch = async () => {
        await clearServiceToken()
        dispatch(resetAppSession())
        await AsyncStorage.setItem('token', account.token)
        syncToken(account.token)
        dispatch(setToken(account.token))
        dispatch(setIsLoggedIn(true))

        try {
            const profileRes = await getUserProfile()
            if (profileRes?.data && appStore.getState().user.isLoggedIn) {
                dispatch(setUserInfo(profileRes.data))
            }
            getUserType({ email: account.email })
                .then((res) => {
                    if (res?.extra?.code === 0) dispatch(setUserType(res.data))
                })
                .catch(() => {})
        } catch (profileError) {
            console.error('[switchAccount] refresh profile failed:', profileError)
        }

        await persistor.flush()
        navigation.reset({
            index: 0,
            routes: [{ name: 'BottomTabs' }],
        })
    }

    const handleVerify = async () => {
        if (!account || verifying || switching) return
        Keyboard.dismiss()
        setError('')

        if (!account.passwordVerifier) {
            setError(t('switch_account_password_not_saved'))
            return
        }
        if (!password) {
            setError(t('switch_account_enter_password'))
            return
        }

        setVerifying(true)
        try {
            const isPasswordValid = await verifyLocalPassword(password, account.passwordVerifier)
            if (!isPasswordValid) {
                setError(t('switch_account_password_error'))
                return
            }

            setSwitching(true)
            await finishSwitch()
        } catch (verifyError) {
            console.error('[switchAccount] verify failed:', verifyError)
            toast.show({ message: t('switch_account_failed'), type: 'error' })
        } finally {
            setVerifying(false)
            setSwitching(false)
        }
    }

    return (
        <View className="flex-1 bg-[--bg-color]" style={styles.screen}>
            {step === 1 ? (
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
                        textStyle={styles.nextButtonText}
                        loading={nextLoading}
                        // disabled={!email}
                        onPress={handleNext}
                    >
                        {t('switch_account_next')}
                    </AppButton>
                </>
            ) : (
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
                        label={t('switch_account_password_label')}
                        value={password}
                        onChangeText={(value) => {
                            setPassword(value)
                            if (error) setError('')
                        }}
                        secureTextEntry={!passwordVisible}
                        autoCapitalize="none"
                        placeholder={t('switch_account_enter_password')}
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
                        error={error}
                        containerStyle={styles.passwordInput}
                        inputWrapperStyle={styles.inputWrapper}
                        inputStyle={styles.inputText}
                        leftSlotStyle={styles.leftSlot}
                    />

                    <AppButton
                        className="rounded-full"
                        style={styles.verifyButton}
                        loading={verifying || switching}
                        // disabled={!password}
                        onPress={handleVerify}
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
                            {t('switch_account_forgot_password')}
                        </AppText>
                    </Pressable>
                </>
            )}

            <Modal visible={switching} transparent animationType="fade" statusBarTranslucent>
                <View style={styles.overlay}>
                    <View className="bg-[--bg-color]" style={styles.loadingCard}>
                        <Spinner size="large" color="green" />
                        <AppText
                            className="text-[--color-text]"
                            style={styles.loadingTitle}
                            fontFamily="medium"
                        >
                            {t('switch_account_switching')}
                        </AppText>
                        <AppText className="text-[--color-text-subtle]" style={styles.loadingName}>
                            {getAccountDisplayName(account)}
                        </AppText>
                    </View>
                </View>
            </Modal>
        </View>
    )
}

const styles = StyleSheet.create({
    screen: { paddingHorizontal: proportionalScale(24), paddingTop: proportionalVerticalScale(28) },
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
    nextButtonText: {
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
    forgotText: { fontSize: proportionalFontScale(16) },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.58)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingCard: {
        width: proportionalScale(240),
        borderRadius: proportionalScale(18),
        alignItems: 'center',
        paddingVertical: proportionalVerticalScale(34),
        paddingHorizontal: proportionalScale(20),
    },
    loadingTitle: {
        marginTop: proportionalVerticalScale(20),
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(24),
        fontWeight: '500',
    },
    loadingName: { marginTop: proportionalVerticalScale(8), fontSize: proportionalFontScale(14) },
})
