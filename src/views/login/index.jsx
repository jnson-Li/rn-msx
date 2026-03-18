import { useState, useEffect, useRef } from 'react'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Button, ButtonText, ButtonSpinner, ButtonIcon, ButtonGroup } from '@/components/ui/button'
import { Input, InputField, HStack, VStack, InputSlot } from '@/components/ui'
import {
    Modal,
    ModalBackdrop,
    ModalContent,
    ModalCloseButton,
    ModalHeader,
    ModalBody,
    ModalFooter,
} from '@/components/ui/modal'
import { Heading } from '@/components/ui/heading'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import {
    View,
    Text,
    TouchableOpacity,
    SafeAreaView,
    Keyboard,
    Platform,
    ScrollView,
    KeyboardAvoidingView,
} from 'react-native'
import { sendEmailCode, emailLogin, getUserProfile } from '@/api/auth'
import { useToast } from '@/hooks/useToast.jsx'
import { useTranslation } from 'react-i18next'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { setUserInfo, setIsLoggedIn, setFirstLogin } from '@/store/slices/userslices'
import MarqueeText from './components/MarqueeText'
import InfoLogin from '../../assets/icon/InfoLogin'
import VerificationCodeInput from '@/components/VerificationCodeInput'
import AlignAndroidText from '@/components/AlignAndroidText'
import 'react-native-get-random-values'
import { v4 } from 'uuid'
import * as Device from 'expo-device'
import { useNavigation } from '@react-navigation/core'
import { persistor } from '@/store'
const env = process.env.EXPO_PUBLIC_APP_VARIANT
import TermService from './components/TermService'
import PrivacyProtection from './components/PrivacyProtection'
import LoginComponents from './components/LoginComponents'
import RegisterComponents from './components/RegisterComponents'
const DOMAINS = [
    '@gmail.com',
    '@hotmail.com',
    '@yahoo.com',
    '@163.com',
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
    const { theme, loginOrRegister } = useSelector((state) => state.user)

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
    const [confirmSendModule, setConfirmSendModule] = useState(false)
    const [PrivacyProtectionModule, setPrivacyProtectionModule] = useState(false)

    const confirmSendModuleClose = () => {
        setConfirmSendModule(false)
    }
    const PrivacyProtectionClose = () => {
        setPrivacyProtectionModule(false)
    }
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
                    offset: 0,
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
                    offset: 0,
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
                offset: 0,
                isLogin: true,
            })
        } finally {
            setCodeLoading(false)
        }
    }

    const getDeviceId = () => {
        if (Platform.OS === 'android') {
            return `${Device.brand}_${Device.deviceName}:${v4()}`
        } else {
            return `${Device.brand}_${Device.modelName}:${v4()}`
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
        } catch (e) {
            console.error('保存token失败:', e)
        }
    }

    return (
        <SafeAreaView
            className="flex-1 p-4 pt-16 bg-[--bg-color]"
            style={{ paddingBottom: insets.bottom }}
        >
            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ flexGrow: 1 }}
                >
                    {loginOrRegister === 'login' ? (
                        <LoginComponents
                            redirectTo={redirectTo}
                            setMACCodeModal={setMACCodeModal}
                        />
                    ) : (
                        <RegisterComponents setMACCodeModal={setMACCodeModal} />
                    )}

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
                        }}
                    >
                        <Text className="text-[--color-text-weak] text-[12px]">
                            {t('login_foot_tip1')}
                        </Text>
                        <TouchableOpacity onPress={() => setConfirmSendModule(true)}>
                            <Text className="text-[--color-text] text-[12px]">
                                {t('login_foot_tip2')}
                            </Text>
                        </TouchableOpacity>
                        <Text className="text-[--color-text-weak] text-[12px]">
                            {t('login_foot_tip3')}
                        </Text>
                        <TouchableOpacity onPress={() => setPrivacyProtectionModule(true)}>
                            <Text className="text-[--color-text] text-[12px]">
                                {t('login_foot_tip4')}
                            </Text>
                        </TouchableOpacity>
                    </HStack>
                </ScrollView>
            </KeyboardAvoidingView>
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
                        <Text className="text-[--color-text] mt-4">{t('login_not_code_tip1')}</Text>
                        <Text className="text-[--color-text] mt-4">{t('login_not_code_tip2')}</Text>
                        <Text className="text-[--color-text] mt-4">{t('login_not_code_tip3')}</Text>
                        <Text className="text-[--color-text] mt-4">{t('login_not_code_tip4')}</Text>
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
            {/* <Modal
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
            </Modal> */}
            <TermService
                confirmSendModule={confirmSendModule}
                confirmSendModuleClose={confirmSendModuleClose}
            />
            <PrivacyProtection
                PrivacyProtectionModule={PrivacyProtectionModule}
                PrivacyProtectionClose={PrivacyProtectionClose}
            />
        </SafeAreaView>
    )
}
export default Login
