import React, { useState, useEffect, useRef, useMemo } from 'react'
import {
    View,
    Text,
    TouchableOpacity,
    Pressable,
    ActivityIndicator,
    ScrollView,
    Keyboard,
} from 'react-native'
import { useForm, Controller } from 'react-hook-form'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { useNavigation } from '@react-navigation/native'
import AsyncStorage from '@react-native-async-storage/async-storage'

// 业务 API
import { sendEmailCode, xcardUserRegisterV2, getUserProfile } from '@/api/auth'
import { setUserInfo, setIsLoggedIn, setLoginOrRegister } from '@/store/slices/userslices'

import { md5Password } from '@/utils/crypto'
import translations from './code-info'

import Icon from '@/components/Icon'
import FormInput from '@/components/FormInput'
import AppButton from '@/components/AppButton'
import { HStack, VStack } from '@/components/ui'
import AlignAndroidText from '@/components/AlignAndroidText'
import LoginBack from '@/assets/icon/LoginBack'
import { CloseIcon } from '@/assets/icon'
import { useToast } from '@/hooks/useToast.jsx'
import useReplayPendingAction from '@/hooks/useReplayPendingAction'

const DOMAINS = [
    '@gmail.com',
    '@hotmail.com',
    '@yahoo.com',
    '@163.com',
    '@qq.com',
    '@outlook.com',
    '@icloud.com',
]

const RegisterComponents = ({ setMACCodeModal }) => {
    const navigation = useNavigation()
    const dispatch = useDispatch()
    const { t, i18n } = useTranslation()
    const toast = useToast()

    // 状态管理
    const [step, setStep] = useState(1)
    const [formData, setFormData] = useState({})
    const [loginLoading, setLoginLoading] = useState(false)
    const [codeLoading, setCodeLoading] = useState(false)
    const [countdown, setCountdown] = useState(0)
    const [firstMAC, setFirstMAC] = useState(false)
    const [passwordVisible, setPasswordVisible] = useState(false)
    const [showSuggestions, setShowSuggestions] = useState(false)
    const [suggestions, setSuggestions] = useState([])
    const [isFocused, setIsFocused] = useState(false)
    const [showInvitationCode, setShowInvitationCode] = useState(false)

    const timerRef = useRef(null)
    const currentLang = i18n.language || 'en'
    const t_local = translations[currentLang] || translations.en
    const { replayPendingAction } = useReplayPendingAction()

    // React Hook Form 初始化
    const {
        control,
        clearErrors,
        handleSubmit,
        watch,
        setValue,
        formState: { errors },
    } = useForm({
        defaultValues: {
            email: '',
            xcard: '',
            invitationCode: '',
            code: '',
            password: '',
        },
        mode: 'onChange',
    })

    const email = watch('email')
    const xcardValue = watch('xcard')
    const invitationValue = watch('invitationCode')

    const handleFieldChange = (name, text, onChange) => {
        if (onChange) {
            onChange(text)
        } else {
            setValue(name, text, {
                shouldValidate: true,
                shouldDirty: true,
            })
        }

        if (!text.trim()) {
            clearErrors(name)
        }
    }

    const startCountdown = () => {
        setCountdown(60)
        if (timerRef.current) clearInterval(timerRef.current)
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
            const response = await sendEmailCode({
                email: formData.email,
                code_type: 'register',
            })
            console.log('[ response ] >', response)
            if (response.extra.code === 0) {
                toast.show({
                    message: t('bind_email_success_sent'),
                    type: 'success',
                    duration: 2000,
                    position: 'bottom',
                    offset: 0,
                    isLogin: true,
                })
                setFirstMAC(true)
                startCountdown()
            } else if (response.extra.code === 12304) {
                toast.show({
                    message: t_local.stonks_account_exists_autologin,
                    type: 'error',
                    duration: 2000,
                    position: 'bottom',
                    offset: 0,
                    isLogin: true,
                })
                initForm(3)
            } else {
                toast.show({
                    message: response.extra.msg,
                    type: 'error',
                    duration: 2000,
                    position: 'bottom',
                    offset: 0,
                    isLogin: true,
                })
            }
        } catch (error) {
            toast.show({
                message: t('send_code_failed'),
                type: 'error',
                duration: 2000,
                position: 'bottom',
                offset: 0,
                isLogin: true,
            })
            console.error('发送验证码失败:', error)
        } finally {
            setCodeLoading(false)
        }
    }

    // 1. 确保 formatCardNumber 函数能够正确处理删除
    const formatCardNumber = (value = '') => {
        // 提取数字并限制 16 位
        const numbers = value.replace(/\D/g, '').slice(0, 16)
        // 每 4 位加一个空格
        return numbers.replace(/(\d{4})(?=\d)/g, '$1 ').trim()
    }

    const onSubmit = async (values) => {
        const cleanXcard = values.xcard ? values.xcard.replace(/\s/g, '') : ''
        const currentData = { ...formData, ...values, xcard: cleanXcard }
        setFormData(currentData)

        if (step === 1) {
            setStep(2)
        } else if (step === 2) {
            if (cleanXcard && cleanXcard.length === 16) {
                setStep(3)
            } else {
                handleFinalRegister(currentData)
            }
        } else if (step === 3) {
            handleFinalRegister(currentData)
        }
    }
    const storeData = async (value) => {
        try {
            await AsyncStorage.setItem('token', value)
            dispatch(setIsLoggedIn(true))
            const res = await getUserProfile()
            dispatch(setUserInfo(res.data))
            await replayPendingAction()

            navigation.reset({
                index: 0,
                routes: [{ name: 'LoginSuccess' }],
            })
            dispatch(setLoginOrRegister('login'))
        } catch (e) {
            console.error('保存token失败:', e)
        }
    }

    const initForm = async (type) => {
        try {
            if (timerRef.current) {
                clearInterval(timerRef.current)
            }
            if (type === 3) {
                dispatch(setLoginOrRegister('login'))
            }
        } catch (err) {
            console.error('[ initForm error ]', err)
        } finally {
            setCountdown(0)
            setFirstMAC(false)
            reset()
        }
    }
    const handleFinalRegister = async (data) => {
        setLoginLoading(true)
        try {
            Keyboard.dismiss()
            const encryptedPwd = await md5Password(data.password || '')
            const res = await xcardUserRegisterV2({
                email: data.email,
                email_code: data.code,
                pwd: encryptedPwd,
                confirm_pwd: encryptedPwd,
                device_id: 'app',
                xCardInviteCode: data.invitationCode,
                cardNumber: data.xcard?.replace(/\s/g, ''),
            })

            if (res.extra.code === 0) {
                toast.show({
                    message: t_local.stonks_register_success,
                    type: 'success',
                    duration: 2000,
                    position: 'bottom',
                    offset: 0,
                    isLogin: true,
                })
                await storeData(res.data?.token)
                initForm()
            } else {
                toast.show({
                    message: res.extra.msg || t_local.stonks_register_failed_retr,
                    type: 'error',
                    duration: 2000,
                    position: 'bottom',
                    offset: 0,
                    isLogin: true,
                })
            }
        } catch (e) {
            console.error(e)
            toast.show({
                message: t_local.stonks_register_failed_retr,
                type: 'error',
                duration: 2000,
                position: 'bottom',
                offset: 0,
                isLogin: true,
            })
        } finally {
            setLoginLoading(false)
        }
    }
    const getFieldError = (name, value) => {
        if (!value?.trim()) return undefined

        const err = errors[name]
        return err?.message ? String(err.message) : undefined
    }
    const handleClearEmail = () => {
        handleFieldChange('email', '')
        setSuggestions([])
        setShowSuggestions(false)
    }
    const handleEmailChange = (text) => {
        handleFieldChange('email', text)

        if (!text.trim()) {
            setSuggestions([])
            setShowSuggestions(false)
            return
        }

        const atIndex = text.indexOf('@')

        if (atIndex === -1) {
            setSuggestions(DOMAINS.map((domain) => text + domain))
            setShowSuggestions(text.length > 0)
        } else {
            const username = text.substring(0, atIndex)
            const partialDomain = text.substring(atIndex)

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
    }
    const goToLogin = () => {
        navigation.reset({
            index: 0,
            routes: [{ name: 'BottomTabs' }],
        })
    }
    const titleText = useMemo(() => {
        if (step === 1) return t_local.stonks_welcome_to_msx
        if (step === 2) return t_local.stonks_email_verification
        return t_local.stonks_create_password
    }, [step, t_local])

    return (
        <View className="flex-1">
            <HStack className="items-center justify-between w-full">
                <TouchableOpacity onPress={() => (step > 1 ? setStep(step - 1) : goToLogin())}>
                    <LoginBack />
                </TouchableOpacity>
                {step === 1 && (
                    <TouchableOpacity onPress={() => dispatch(setLoginOrRegister('login'))}>
                        <Text className="text-[16px] font-medium text-[--color-text-green-deep]">
                            {t_local.login}
                        </Text>
                    </TouchableOpacity>
                )}
            </HStack>

            <View className="flex-1">
                <Text className="pt-6 text-[24px] font-semibold text-[--color-text]">
                    {titleText}
                </Text>

                <View className="mt-8">
                    {step === 1 && (
                        <>
                            <Controller
                                control={control}
                                name="email"
                                rules={{
                                    validate: (value) => {
                                        const num =
                                            /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(
                                                value || '',
                                            ) && (value || '').split('@')[0].length

                                        return num || t_local.stonks_valid_email
                                    },
                                }}
                                render={({ field: { value } }) => (
                                    <FormInput
                                        label={t('commonall_enterfield_title_email')}
                                        value={value}
                                        onFocus={() => setIsFocused(true)}
                                        onBlur={() => setIsFocused(false)}
                                        onChangeText={handleEmailChange}
                                        placeholder={t_local.stonks_input_email}
                                        autoCapitalize="none"
                                        keyboardType="email-address"
                                        error={getFieldError('email', value)}
                                        rightIcon={email ? <CloseIcon size={16} /> : null}
                                        onPressRightIcon={email ? handleClearEmail : undefined}
                                        containerClassName="mt-8"
                                        rightSlotClassName="min-w-[20px]"
                                    />
                                )}
                            />
                            {/* 邮箱后缀建议列表 */}
                            {isFocused && showSuggestions && suggestions.length > 0 && (
                                <View className="z-50 w-full my-2 bg-[--color-background-primary80] rounded-xl ">
                                    {suggestions.map((item) => (
                                        <TouchableOpacity
                                            key={item}
                                            className="p-3 border-b border-[--color-border-weak] last:border-b-0"
                                            onPress={() => {
                                                setValue('email', item, { shouldValidate: true })
                                                setShowSuggestions(false)
                                            }}
                                        >
                                            <Text className="text-[14px] text-[--color-text]">
                                                {item}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            )}
                            <HStack className="justify-between mt-6 mb-2">
                                <AlignAndroidText className="text-[14px] text-[--color-text]">
                                    {t_local.stonks_bind_xcard}
                                </AlignAndroidText>
                            </HStack>

                            <Controller
                                control={control}
                                name="xcard"
                                rules={{
                                    validate: (value) => {
                                        if (!value) return true // 如果为空，校验通过（因为是可选）
                                        const pureNumber = value.replace(/\s/g, '') // 去掉格式化空格
                                        return (
                                            /^\d{16}$/.test(pureNumber) ||
                                            t_local.stonks_invalid_xcard_number
                                        )
                                    },
                                }}
                                render={({ field: { value, onChange } }) => (
                                    <FormInput
                                        editable={!invitationValue}
                                        placeholder={t_local.stonks_input_xcard_number}
                                        inputWrapperClassName={
                                            !!invitationValue
                                                ? 'bg-[--color-background-primary100]'
                                                : ''
                                        }
                                        keyboardType="numeric"
                                        value={value}
                                        onChangeText={(t) => onChange(formatCardNumber(t))}
                                        error={errors.xcard?.message}
                                    />
                                )}
                            />
                            <TouchableOpacity
                                className="flex-row items-center mt-4"
                                onPress={() => setShowInvitationCode(!showInvitationCode)}
                            >
                                <AlignAndroidText
                                    fontWeight="medium"
                                    className="text-[14px] text-[--color-text]"
                                >
                                    {t_local.stonks_invite_code_optional}
                                </AlignAndroidText>
                                <Icon
                                    icon="&#xe69b;"
                                    className="ml-1 text-[--color-text]"
                                    style={{
                                        transform: [
                                            { rotate: showInvitationCode ? '180deg' : '0deg' },
                                        ],
                                    }}
                                    size={16}
                                />
                            </TouchableOpacity>
                            {showInvitationCode && (
                                <Controller
                                    control={control}
                                    name="invitationCode"
                                    render={({ field: { value, onChange } }) => (
                                        <FormInput
                                            containerClassName="mt-2"
                                            editable={!xcardValue}
                                            placeholder={t_local.login_input_invite}
                                            value={value}
                                            onChangeText={onChange}
                                            inputWrapperClassName={
                                                !!xcardValue
                                                    ? 'bg-[--color-background-primary100]'
                                                    : ''
                                            }
                                        />
                                    )}
                                />
                            )}
                        </>
                    )}

                    {step === 2 && (
                        <>
                            <Text className="pb-8 text-[14px] text-[--color-text-weak] leading-5">
                                {t_local.stonks_input_email_2} {formData.email}{' '}
                                {t_local.stonks_received_verification_code}
                            </Text>
                            <Controller
                                control={control}
                                name="code"
                                rules={{
                                    required: {
                                        value: true,
                                        message: t_local.login_code_check,
                                    },
                                    pattern: {
                                        value: /^\d{6}$/,
                                        message: t_local.login_code_check,
                                    },
                                }}
                                render={({ field: { value, onChange } }) => (
                                    <FormInput
                                        label={t_local.security_email_code}
                                        placeholder={t_local.stonks_input_captcha}
                                        keyboardType="number-pad"
                                        maxLength={6}
                                        value={value}
                                        onChangeText={onChange}
                                        error={errors.code?.message}
                                        rightIcon={
                                            codeLoading ? (
                                                <ActivityIndicator size="small" />
                                            ) : (
                                                <Pressable
                                                    className={`rounded-lg px-2 py-2 ${countdown > 0 ? 'bg-[--color-text-placeholder]' : 'bg-[--color-text-green]'}`}
                                                    onPress={() => {
                                                        if (countdown === 0) {
                                                            // 【待标注】此处原 Web 版调用了 showCaptcha()，RN 需确认验证码方案
                                                            handleSendCode()
                                                        }
                                                    }}
                                                >
                                                    <AlignAndroidText
                                                        className={`text-[12px] ${countdown > 0 ? 'text-[--color-text-subtle]' : 'text-[#000]'}`}
                                                    >
                                                        {countdown > 0
                                                            ? `${t_local.login_code_time}${countdown}S`
                                                            : !firstMAC
                                                              ? t_local.login_send_code
                                                              : t_local.login_resend_code}
                                                    </AlignAndroidText>
                                                </Pressable>
                                            )
                                        }
                                    />
                                )}
                            />
                            <TouchableOpacity
                                className="flex-row items-center mt-4"
                                onPress={() => setMACCodeModal(true)}
                            >
                                <Icon
                                    icon="&#xe6b9;"
                                    size={13}
                                    className="mr-1 text-[--color-text-green-deep]"
                                />
                                <AlignAndroidText className="text-[13px] font-medium text-[--color-text-green-deep]">
                                    {t_local.stonks_code_not_received}
                                </AlignAndroidText>
                            </TouchableOpacity>
                        </>
                    )}

                    {step === 3 && (
                        <>
                            <VStack className="mb-6">
                                <Text className="text-[14px] text-[--color-text-weak]">
                                    {t_local.stonks_password_rule_length}
                                </Text>
                                <Text className="text-[14px] text-[--color-text-weak]">
                                    {t_local.stonks_password_rule_number}
                                </Text>
                                <Text className="text-[14px] text-[--color-text-weak]">
                                    {t_local.stonks_password_rule_letter}
                                </Text>
                            </VStack>
                            <Controller
                                control={control}
                                name="password"
                                rules={{
                                    required: true,
                                    pattern:
                                        /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d!@#$%^&*()_\-+=<>?{}[\]~]{8,16}$/,
                                }}
                                render={({ field: { value, onChange } }) => (
                                    <FormInput
                                        label={t_local.stonks_password}
                                        secureTextEntry={!passwordVisible}
                                        value={value}
                                        onChangeText={onChange}
                                        placeholder={t_local.stonks_input_password}
                                        rightIcon={
                                            passwordVisible ? (
                                                <Icon
                                                    size={16}
                                                    className="ml-2 text-[--color-icon-subtle]"
                                                    icon="&#xe6b6;"
                                                />
                                            ) : (
                                                <Icon
                                                    size={16}
                                                    className="ml-2 text-[--color-icon-subtle]"
                                                    icon="&#xe6b7;"
                                                />
                                            )
                                        }
                                        onPressRightIcon={() =>
                                            setPasswordVisible(!passwordVisible)
                                        }
                                        error={errors.password ? t_local.login_password_rule : ''}
                                    />
                                )}
                            />
                        </>
                    )}

                    <AppButton
                        className="mt-10"
                        onPress={handleSubmit(onSubmit)}
                        loading={loginLoading}
                    >
                        {step === 1 ? t_local.stonks_create_account_v2 : t_local.stonks_continue}
                    </AppButton>
                </View>
            </View>
        </View>
    )
}

export default RegisterComponents
