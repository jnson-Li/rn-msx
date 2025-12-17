import { useState, useEffect, useRef } from 'react'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Button, ButtonText, ButtonSpinner, ButtonIcon, ButtonGroup } from '@/components/ui/button'
import { Input, InputField, HStack, VStack, InputSlot } from '@/components/ui'
import crashlytics from '@react-native-firebase/crashlytics'
import {
    Modal,
    ModalBackdrop,
    ModalContent,
    ModalCloseButton,
    ModalHeader,
    ModalBody,
    ModalFooter,
} from '@/components/ui/modal'
import { Icon as GUIcon, CloseIcon } from '@/components/ui/icon'
import { Heading } from '@/components/ui/heading'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import { View, Text, TouchableOpacity, Image, Keyboard, Platform } from 'react-native'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { sendEmailCode, emailLogin, getUserProfile } from '@/api/auth'
import { useToast } from '@/hooks/useToast.jsx'
import { useTranslation } from 'react-i18next'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { setUserInfo, setIsLoggedIn, setFirstLogin } from '@/store/slices/userslices'
import Icon from '@/components/Icon'
import MarqueeText from './components/MarqueeText'
import InfoLogin from '../../assets/icon/InfoLogin'
import VerificationCodeInput from '@/components/VerificationCodeInput'
import AlignAndroidText from '@/components/AlignAndroidText'
import * as Linking from 'expo-linking'
import 'react-native-get-random-values'
import { v4 } from 'uuid'
import * as Device from 'expo-device'
import { useNavigation } from '@react-navigation/core'
import { persistor } from '@/store'
const env = process.env.EXPO_PUBLIC_APP_VARIANT

import LoginBack from '@/assets/icon/LoginBack'
const DOMAINS = [
    '@gmail.com',
    '@hotmail.com',
    '@yahoo.com',
    '@qq.com',
    '@outlook.com',
    '@icloud.com',
]
const Login = ({ route }) => {
    const [isFocus, setIsFocus] = useState(false)
    const [isFocusCode, setIsFocusCode] = useState(false)
    const [emailError, setEmailError] = useState(false)
    const [MACCodeError, setMACCodeError] = useState(false)
    const [MACCodeModal, setMACCodeModal] = useState(false)
    const { theme, isFirstLogin } = useSelector((state) => state.user)
    const [email, setEmail] = useState('')
    const toast = useToast()
    const { t, i18n } = useTranslation()
    const dispatch = useDispatch()
    const [show2FAModal, setShow2FAModal] = useState(false)
    const [code, setCode] = useState('')
    const [loginLoading, setLoginLoading] = useState(false)
    const [codeLoading, setCodeLoading] = useState(false)
    const [countdown, setCountdown] = useState(0)
    const [code2FA, setCode2FA] = useState('')
    const [codeError2FA, setCodeError2FA] = useState(false)
    const [firstMAC, setFirstMAC] = useState(false)
    const [suggestions, setSuggestions] = useState([])
    const [showSuggestions, setShowSuggestions] = useState(false)
    const navigation = useNavigation()
    const redirectTo = route?.params?.stack || null
    const insets = useSafeAreaInsets()

    const handleEmailChange = (text) => {
        setEmail(text)

        // 检查是否包含@符号
        const atIndex = text.indexOf('@')

        if (atIndex === -1) {
            // 没有@符号，显示所有域名建议
            setSuggestions(DOMAINS.map((domain) => text + domain))
            setShowSuggestions(text.length > 0)
        } else {
            // 有@符号，匹配相关域名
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

    const handleSuggestionPress = (suggestion) => {
        setEmail(suggestion)
        setShowSuggestions(false)
        Keyboard.dismiss()
    }

    const get2FACodeValue = (value) => {
        setCode2FA(value)
    }

    const goToLogin = () => {
        navigation.reset({
            index: 0,
            routes: [{ name: 'BottomTabs' }],
        })
    }

    // 发送验证码
    const handleSendCode = async () => {
        if (codeLoading) return
        try {
            // 简单的邮箱格式验证
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
            if (!emailRegex.test(email)) {
                setEmailError(true)
                return
            } else {
                setEmailError(false)
            }

            setCodeLoading(true)
            const response = await sendEmailCode({
                email: email,
                code_type: 'login', // 'login' 或 'register'
            })
            console.log('[ response ] >', response)
            if (response.extra.code === 0) {
                toast.show({
                    message: t('bind_email_success_sent'),
                    type: 'success',
                    duration: 2000,
                    position: 'bottom',
                    offset: 60,
                    isLogin: true,
                })
                setFirstMAC(true)
                // 开始倒计时
                setCountdown(60)
                const timer = setInterval(() => {
                    setCountdown((prev) => {
                        if (prev <= 1) {
                            clearInterval(timer)
                            return 0
                        }
                        return prev - 1
                    })
                }, 1000)
            } else {
                toast.show({
                    message: response.msg || t('change_email_error_send_failed'),
                    type: 'error',
                    duration: 2000,
                    position: 'bottom',
                    offset: 60,
                    isLogin: true,
                })
            }
        } catch (error) {
            console.error('发送验证码失败:', error)
            toast.show({
                message: t('change_email_error_send_failed'),
                type: 'error',
                duration: 2000,
                position: 'bottom',
                offset: 60,
                isLogin: true,
            })
            crashlytics().recordError(error)
        } finally {
            setCodeLoading(false)
        }
    }

    const handleNavigate = async (to) => {
        try {
            switch (to) {
                case '1':
                    await Linking.openURL(`https://msx.com/term-service`)
                    break
                case '2':
                    await Linking.openURL(`https://msx.com/privacy-protection`)
                    break
                default:
                    break
            }
        } catch (error) {
            console.error('隐私条款跳转失败:', error)
        }
    }
    const getDeviceId = () => {
        if (Platform.OS === 'android') {
            return `${Device.brand}_${Device.deviceName}:${v4()}`
        } else {
            return `${Device.brand}_${Device.modelName}:${v4()}`
        }
    }
    console.log('[ routes ] >', route)
    // 登录
    const handleLogin = async (values) => {
        if (loginLoading) return
        const codeRegex = /^\d{6}$/
        if (!codeRegex.test(code)) {
            setMACCodeError(true)
            return
        } else {
            setMACCodeError(false)
        }

        if (show2FAModal && !codeRegex.test(code2FA)) {
            setCodeError2FA(true)
            return
        }

        Keyboard.dismiss()
        try {
            crashlytics().log('User signed in.')
            setLoginLoading(true)
            const response = await emailLogin({
                email: email,
                email_code: code,
                '2fa_code': code2FA,
                device_id: getDeviceId(),
            })
            console.log('[ 登录返回 ] >', response)
            if (response.extra.code === 0 && response.data.token) {
                toast.show({
                    message: t('login_success'),
                    type: 'success',
                    duration: 2000,
                    position: 'bottom',
                    offset: 60,
                    isLogin: true,
                })
                storeData(response.data.token)
            } else if (response.extra.code === 400) {
                toast.show({
                    message: response.extra.msg,
                    type: 'error',
                    duration: 2000,
                    position: 'bottom',
                    offset: 60,
                    isLogin: true,
                })
            } else if (response.extra.code === 4102) {
                setShow2FAModal(true)
            } else if (response.extra.code === 4103) {
                setCodeError2FA(true)
            }
        } catch (error) {
            toast.show({
                message: error.msg || t('login_failed'),
                type: 'error',
                duration: 2000,
                position: 'bottom',
                offset: 60,
                isLogin: true,
            })
            console.error('登录失败:', error)
            crashlytics().recordError(error)
        } finally {
            setLoginLoading(false)
        }
    }

    const storeData = async (value) => {
        try {
            await AsyncStorage.setItem('token', value)
            dispatch(setIsLoggedIn(true))
            dispatch(setFirstLogin(false))
            const res = await getUserProfile()
            dispatch(setUserInfo(res.data))
            if (redirectTo) {
                navigation.reset({
                    index: 0,
                    routes: [{ name: 'BottomTabs', params: { screen: redirectTo } }],
                })
            } else {
                navigation.reset({
                    index: 0,
                    routes: [{ name: 'BottomTabs' }],
                })
            }
            crashlytics().setAttributes(res.data)
        } catch (e) {
            crashlytics().recordError(e)
            console.error('保存token失败:', e)
        }
    }

    return (
        <KeyboardAwareScrollView
            style={{ flex: 1, paddingBottom: insets.bottom }}
            contentContainerStyle={{ flexGrow: 1 }}
            enableOnAndroid={false}
            extraHeight={100}
            keyboardShouldPersistTaps="handled"
            enableAutomaticScroll={true}
        >
            <VStack className="flex-1 p-4 pt-20 bg-[--color-text-high] ">
                <HStack className="items-center justify-between w-full">
                    <TouchableOpacity onPress={() => goToLogin()}>
                        <LoginBack />
                    </TouchableOpacity>
                    <Text className="text-[--color-text] text-[16px] font-medium">
                        {!isFirstLogin
                            ? t('commonall_modal_btn_log_in')
                            : t('commonall_modal_btn_sign_in')}
                    </Text>
                </HStack>
                <MarqueeText text={t('login_top_tip')} />
                <Text className="text-[--color-text] py-6 text-[24px] font-semibold">
                    {!isFirstLogin ? t('login_welcome_back') : t('login_welcome_MSX')}
                </Text>
                <VStack className="w-full ">
                    <Input
                        className={`mb-2 rounded-xl h-14   ${!isFocus ? 'border-[--color-text-subtle]' : emailError ? 'border-[--color-text-error]' : 'border-[--color-text]'}  mt-2 `}
                        variant="outline"
                        size="md"
                        isDisabled={false}
                        isInvalid={false}
                        isReadOnly={false}
                        onBlur={() => {
                            setIsFocus(false)
                            setTimeout(() => setShowSuggestions(false), 200)
                        }}
                        onFocus={() => {
                            setIsFocus(true)
                            if (email && !email.includes('@')) {
                                setSuggestions(DOMAINS.map((domain) => email + domain))
                                setShowSuggestions(true)
                            }
                        }}
                    >
                        <InputField
                            className="text-[--color-text]"
                            keyboardType="email-address"
                            placeholderTextColor={
                                theme == 'dark'
                                    ? jsTheme.dark.colorTextSubtle
                                    : jsTheme.light.colorTextSubtle
                            }
                            placeholder={t('bind_email_validation_required')}
                            value={email}
                            onChangeText={(text) => {
                                handleEmailChange(text)
                            }}
                        />
                        <InputSlot className="flex-row items-center justify-center h-full pr-3 ">
                            {email != '' && (
                                <TouchableOpacity
                                    className="items-center justify-center"
                                    onPress={() => {
                                        setEmail('')
                                    }}
                                >
                                    <Icon
                                        size={16}
                                        style={{
                                            color:
                                                theme == 'dark'
                                                    ? 'rgba(255, 255, 255, 0.30)'
                                                    : '#D9D9D9',
                                        }}
                                        icon="&#xe66e;"
                                    />
                                </TouchableOpacity>
                            )}
                        </InputSlot>
                    </Input>

                    {showSuggestions && suggestions.length > 0 && (
                        <VStack className="w-full gap-4 p-4 bg-[--color-background-primary50] rounded-xl  ">
                            {suggestions.map((item) => (
                                <TouchableOpacity
                                    key={item}
                                    className="w-full"
                                    onPress={() => handleSuggestionPress(item)}
                                >
                                    <Text className="text-[--color-text] text-[14px]">{item}</Text>
                                </TouchableOpacity>
                            ))}
                        </VStack>
                    )}
                    {emailError && (
                        <Text className="text-[--color-text-error] text-[12px]">
                            {t('agent_application_invalid_email')}
                        </Text>
                    )}
                    <HStack className="items-center gap-6 mt-4 mb-2">
                        <Input
                            className={`flex-1 h-14 rounded-xl  ${!isFocusCode ? 'border-[--color-text-subtle]' : MACCodeError ? 'border-[--color-text-error]' : 'border-[--color-text]'} `}
                            variant="outline"
                            size="md"
                            isDisabled={false}
                            isInvalid={false}
                            isReadOnly={false}
                            onFocus={() => setIsFocusCode(true)}
                            onBlur={() => setIsFocusCode(false)}
                        >
                            <InputField
                                className="text-[--color-text]"
                                keyboardType="numeric"
                                placeholderTextColor={
                                    theme == 'dark'
                                        ? jsTheme.dark.colorTextSubtle
                                        : jsTheme.light.colorTextSubtle
                                }
                                placeholder={t('bind_email_validation_code_required')}
                                value={code}
                                onChangeText={(text) => {
                                    setCode(text)
                                    const codeRegex = /^\d{6}$/
                                    if (!codeRegex.test(text)) {
                                        setMACCodeError(true)
                                    } else {
                                        setMACCodeError(false)
                                    }
                                }}
                            />
                            <InputSlot className="flex-row items-center justify-center h-full pr-3 ">
                                <Button
                                    className={` rounded-full  p-0 mr-1 items-center justify-center`}
                                    onPress={() => {
                                        handleSendCode('new')
                                    }}
                                    disabled={countdown > 0}
                                >
                                    {codeLoading ? (
                                        <ButtonSpinner color={'#d9d9d9'} />
                                    ) : (
                                        <AlignAndroidText
                                            fontWeight="medium"
                                            className={`${countdown > 0 ? 'text-[--color-text-subtle]' : 'text-[--color-text]'} text-[12px]`}
                                        >
                                            {countdown > 0
                                                ? `${t('login_code_time') + countdown}S`
                                                : !firstMAC
                                                  ? t('bind_email_send_code')
                                                  : t('bind_email_resend_code')}
                                        </AlignAndroidText>
                                    )}
                                </Button>
                                <TouchableOpacity
                                    className="items-center justify-center"
                                    onPress={() => {
                                        setMACCodeModal(true)
                                    }}
                                >
                                    <InfoLogin />
                                </TouchableOpacity>
                            </InputSlot>
                        </Input>
                    </HStack>
                    {MACCodeError && (
                        <Text className="text-[--color-text-error] text-[12px]">
                            {t('login_code_check')}
                        </Text>
                    )}
                </VStack>
                <Button
                    className={`w-full h-14 mt-10 rounded-lg ${email == '' || code == '' || emailError || MACCodeError ? 'bg-[--btn-disabled-bg-color]' : 'bg-[--btn-bg-color]'}  px-4  items-center justify-center`}
                    onPress={() => {
                        handleLogin()
                    }}
                    disabled={
                        loginLoading || email == '' || code == '' || emailError || MACCodeError
                    }
                >
                    {loginLoading && <ButtonSpinner color={'#d9d9d9'} />}

                    <ButtonText className="text-[--color-text-high] text-lg">
                        {!isFirstLogin
                            ? t('commonall_modal_btn_log_in')
                            : t('commonall_modal_btn_sign_in')}
                    </ButtonText>
                </Button>

                {env == 'development' && (
                    <TouchableOpacity
                        className="p-4 mt-12 border border-[--color-text-error]"
                        onPress={() => persistor.purge()}
                    >
                        <Text className="text-[--color-text] text-center text-[12px]">
                            测试环境清除缓存
                        </Text>
                    </TouchableOpacity>
                )}
                <HStack
                    className="flex-wrap items-center justify-center w-full"
                    style={{
                        position: 'absolute',
                        bottom: 50,
                        left: 14,
                    }}
                >
                    <Text className="text-[--color-text-weak] text-[12px]">
                        {t('login_foot_tip1')}
                    </Text>
                    <TouchableOpacity onPress={() => handleNavigate('1')}>
                        <Text className="text-[--color-text] text-[12px]">
                            {t('login_foot_tip2')}
                        </Text>
                    </TouchableOpacity>
                    <Text className="text-[--color-text-weak] text-[12px]">
                        {t('login_foot_tip3')}
                    </Text>
                    <TouchableOpacity onPress={() => handleNavigate('2')}>
                        <Text className="text-[--color-text] text-[12px]">
                            {t('login_foot_tip4')}
                        </Text>
                    </TouchableOpacity>
                </HStack>
                <Modal
                    isOpen={MACCodeModal}
                    onClose={() => {
                        setMACCodeModal(false)
                    }}
                    size="md"
                >
                    <ModalBackdrop className="bg-[#222]" />
                    <ModalContent className="bg-[--modal-bg-color] border-0">
                        <ModalBody>
                            <Text className="text-[--color-text] text-center text-[18px] font-medium ">
                                {t('login_not_code_title')}
                            </Text>
                            <Text className="text-[--color-text] mt-4">
                                {' '}
                                {t('login_not_code_title2')}
                            </Text>
                            <Text className="text-[--color-text] mt-4">
                                {t('login_not_code_tip1')}
                            </Text>
                            <Text className="text-[--color-text] mt-4">
                                {t('login_not_code_tip2')}
                            </Text>
                            <Text className="text-[--color-text] mt-4">
                                {t('login_not_code_tip3')}
                            </Text>
                            <Text className="text-[--color-text] mt-4">
                                {t('login_not_code_tip4')}
                            </Text>
                        </ModalBody>
                        <ModalFooter>
                            <Button
                                className="w-full h-12  rounded-lg px-4 bg-[--btn-bg-color] items-center justify-center"
                                onPress={() => {
                                    setMACCodeModal(false)
                                }}
                            >
                                <ButtonText className="text-[--color-text-high] text-lg">
                                    {t('login_not_code_affirm')}
                                </ButtonText>
                            </Button>
                        </ModalFooter>
                    </ModalContent>
                </Modal>
                <Modal
                    isOpen={show2FAModal}
                    onClose={() => {
                        setCode2FA('')
                        setCodeError2FA(false)
                        setShow2FAModal(false)
                    }}
                    size="md"
                >
                    <ModalBackdrop className="bg-[#222]" />
                    <ModalContent className="bg-[--modal-bg-color] border-0">
                        <ModalHeader>
                            <Heading size="md" className="text-[--color-text]">
                                {t('bind_the_identity_verification_app_tip1')}
                            </Heading>
                            <ModalCloseButton>
                                <GUIcon
                                    as={CloseIcon}
                                    size="md"
                                    className="stroke-background-400 group-[:hover]/modal-close-button:stroke-background-700 group-[:active]/modal-close-button:stroke-background-900 group-[:focus-visible]/modal-close-button:stroke-background-900"
                                />
                            </ModalCloseButton>
                        </ModalHeader>
                        <ModalBody>
                            <Text className="text-[--color-text]">
                                {t('input_verification_code_the_identity_login')}
                            </Text>
                            <VerificationCodeInput getCodeValue={get2FACodeValue} />
                            {codeError2FA && (
                                <Text className="text-[--color-text-error] mt-2 text-[12px]">
                                    {t('verification_code_error')}
                                </Text>
                            )}
                        </ModalBody>
                        <ModalFooter>
                            <Button
                                className="w-full h-12  rounded-lg px-4 bg-[--btn-bg-color] items-center justify-center"
                                onPress={() => {
                                    handleLogin()
                                }}
                                disabled={loginLoading}
                            >
                                {loginLoading ? (
                                    <ButtonSpinner color={'#d9d9d9'} />
                                ) : (
                                    <ButtonText className="text-[--color-text-high] text-lg">
                                        {t('ok_component_okline_common_confirm')}
                                    </ButtonText>
                                )}
                            </Button>
                        </ModalFooter>
                    </ModalContent>
                </Modal>
            </VStack>
        </KeyboardAwareScrollView>
    )
}
export default Login
