import { useState, useEffect } from 'react'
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
import { View, Text } from 'react-native'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { sendEmailCode, emailLogin, getUserProfile } from '@/api/auth'
import { useToast } from '@/hooks/useToast.jsx'
import { useTranslation } from 'react-i18next'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { setUserInfo, setIsLoggedIn } from '@/store/slices/userslices'
import { Image } from 'expo-image'
import iconbg from '../../../assets/icon.png'
import VerificationCodeInput from '@/components/VerificationCodeInput'
const codeRegex = /^\d{6}$/

const Login = () => {
    // If null, no SMS has been sent
    const [isFocus, setIsFocus] = useState(false)
    const [isFocusCode, setIsFocusCode] = useState(false)
    const theme = useSelector((state) => state.user.theme)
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
                toast.show({
                    message: t('agent_application_invalid_email'),
                    type: 'error',
                    duration: 2000,
                    position: 'top',
                    offset: -20,
                })
                return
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
                    position: 'top',
                    offset: -20,
                })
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
                    position: 'top',
                    offset: -20,
                })
            }
        } catch (error) {
            console.error('发送验证码失败:', error)
            toast.show({
                message: t('change_email_error_send_failed'),
                type: 'error',
                duration: 2000,
                position: 'top',
                offset: -20,
            })
            crashlytics().recordError(error)
        } finally {
            setCodeLoading(false)
        }
    }

    // 登录
    const handleLogin = async (values) => {
        if (loginLoading) return
        const codeRegex = /^\d{6}$/
        if (!codeRegex.test(code)) {
            toast.show({
                message: t('change_email_validation_code_length'),
                type: 'error',
                duration: 2000,
                position: 'top',
                offset: -20,
            })
            return
        }

        if (show2FAModal && !codeRegex.test(code2FA)) {
            setCodeError2FA(true)
            return
        }
        try {
            crashlytics().log('User signed in.')
            setLoginLoading(true)
            const response = await emailLogin({
                email: email,
                email_code: code,
                '2fa_code': code2FA,
            })
            console.log('[ 登录返回 ] >', response)
            if (response.extra.code === 0 && response.data.token) {
                toast.show({
                    message: t('login_success'),
                    type: 'success',
                    duration: 2000,
                    position: 'top',
                    offset: -20,
                })
                storeData(response.data.token)
            } else if (response.extra.code === 400) {
                toast.show({
                    message: response.extra.msg,
                    type: 'error',
                    duration: 2000,
                    position: 'top',
                    offset: -20,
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
                position: 'top',
                offset: -20,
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
            const res = await getUserProfile()
            dispatch(setUserInfo(res.data))
            crashlytics().setAttributes(res.data)
        } catch (e) {
            crashlytics().recordError(e)
            console.error('保存token失败:', e)
        }
    }
    return (
        <KeyboardAwareScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ flexGrow: 1 }}
            enableOnAndroid={true}
            extraHeight={100}
            keyboardShouldPersistTaps="handled"
            enableAutomaticScroll={true}
        >
            <View className="flex-1 p-4 pt-20 bg-[--color-background-primary100] ">
                <VStack className="items-center justify-center w-full my-14 ">
                    <Image
                        source={iconbg}
                        style={{
                            width: 80,
                            height: 80,
                            backgroundColor: '#fff',
                            borderRadius: 10,
                        }}
                        contentFit="contain"
                    />
                    <Text className="text-[--color-text] text-[24px] mt-6 font-bold">
                        {t('stonks_all_rwa')}
                    </Text>
                    <Text className="text-[--color-text-weak] mt-6 text-lg">{t('login_tip1')}</Text>
                    <Text className="text-[--color-text-weak] mt-6 ">{t('login_tip2')}</Text>
                </VStack>

                <VStack className="w-full rounded-2xl bg-[--bg-color] border-[--color-border-line] border p-4 ">
                    <Text className="text-[--color-text]">
                        {t('commonall_enterfield_title_email')}
                    </Text>
                    <Input
                        className={`mb-4 rounded-xl h-14 bg-[--color-background-primary100] mt-2 ${isFocus ? '' : 'border-0'} `}
                        variant="outline"
                        size="md"
                        isDisabled={false}
                        isInvalid={false}
                        isReadOnly={false}
                        onFocus={() => setIsFocus(true)}
                        onBlur={() => setIsFocus(false)}
                    >
                        <InputField
                            className="text-[--color-text]"
                            placeholderTextColor={
                                theme == 'dark'
                                    ? jsTheme.dark.colorTextSubtle
                                    : jsTheme.light.colorTextSubtle
                            }
                            placeholder={t('bind_email_validation_required')}
                            value={email}
                            onChangeText={(text) => setEmail(text)}
                        />
                    </Input>
                    <HStack className="items-center gap-6">
                        <Input
                            className={`flex-1 h-14 rounded-xl bg-[--color-background-primary100] ${isFocusCode ? '' : 'border-0'} `}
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
                                onChangeText={(text) => setCode(text)}
                            />
                            <InputSlot className="flex-row items-center justify-center h-full pr-3 ">
                                <Button
                                    className={` ${countdown > 0 ? 'border-[--color-text-subtle]' : 'border-[--color-text]'} border h-10 rounded-full px-2 min-w-24 items-center justify-center`}
                                    onPress={() => {
                                        handleSendCode('new')
                                    }}
                                    disabled={countdown > 0}
                                >
                                    {codeLoading ? (
                                        <ButtonSpinner color={'#d9d9d9'} />
                                    ) : (
                                        <ButtonText
                                            className={`${countdown > 0 ? 'text-[--color-text-subtle]' : 'text-[--color-text]'} text-[12px]`}
                                        >
                                            {countdown > 0
                                                ? `${t('bind_email_resend_code')} (${countdown}S)`
                                                : t('bind_email_send_code')}
                                        </ButtonText>
                                    )}
                                </Button>
                            </InputSlot>
                        </Input>
                    </HStack>
                </VStack>
                <Button
                    className="w-full h-14 mt-10 rounded-full  px-4 bg-[--color-text] items-center justify-center"
                    onPress={() => {
                        handleLogin()
                    }}
                    disabled={loginLoading}
                >
                    {loginLoading && <ButtonSpinner color={'#d9d9d9'} />}

                    <ButtonText className="text-[--color-text-high] text-lg">
                        {t('commonall_modal_btn_log_in')}
                    </ButtonText>
                </Button>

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
                    <ModalContent className="bg-[--bg-color] border-0">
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
                                className="w-full h-12  rounded-full px-4 bg-[--color-text] items-center justify-center"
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
            </View>
        </KeyboardAwareScrollView>
    )
}
export default Login
