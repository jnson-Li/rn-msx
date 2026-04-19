import { useState, useEffect } from 'react'
import { getAuth, onAuthStateChanged, signInWithPhoneNumber } from '@react-native-firebase/auth'
import { Button, ButtonText, ButtonSpinner, ButtonIcon, ButtonGroup } from '@/components/ui/button'
import { Input, InputField, HStack, VStack } from '@/components/ui'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import { View } from 'react-native'
import { sendEmailCode, emailLogin } from '@/api/auth'
import { useToast } from '@/hooks/useToast.jsx'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'

const ChangeEmail = () => {
    // If null, no SMS has been sent
    const [confirm, setConfirm] = useState(null)
    const [isFocus, setIsFocus] = useState(false)
    const [isFocusCode, setIsFocusCode] = useState(false)
    const theme = useSelector((state) => state.user.theme)
    const [newEmail, setNewEmail] = useState('')
    const [oldEmail, setOldEmail] = useState('')
    const toast = useToast()
    const { t, i18n } = useTranslation()

    // verification code (OTP - One-Time-Passcode)
    const [code, setCode] = useState('')
    const [loginStatus, setLoginStatus] = useState(false)
    const [phoneNumber, setPhoneNumber] = useState('')
    const [loginLoading, setLoginLoading] = useState(false)
    const [codeLoading, setCodeLoading] = useState(false)
    const [countdown, setCountdown] = useState(0)

    // 发送验证码
    const handleSendCode = async () => {
        if (codeLoading) return
        try {
            // const email = currentForm.getFieldValue('email')
            if (email.trim() === '') {
                toast.show({
                    message: '请先输入邮箱地址',
                    type: 'error',
                    duration: 2000,
                    position: 'top',
                    offset: -20,
                })
                return
            }

            // 简单的邮箱格式验证
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
            if (!emailRegex.test(email)) {
                toast.show({
                    message: '请先输入正确邮箱地址',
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
                    message: '验证码已发送，请查收邮箱',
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
                    message: response.msg || '发送验证码失败',
                    type: 'error',
                    duration: 2000,
                    position: 'top',
                    offset: -20,
                })
            }
        } catch (error) {
            console.error('发送验证码失败:', error)
            toast.show({
                message: '发送验证码失败，请稍后重试',
                type: 'error',
                duration: 2000,
                position: 'top',
                offset: -20,
            })
        } finally {
            setCodeLoading(false)
        }
    }

    // 登录
    const handleLogin = async (values) => {
        console.log('----------------')
        if (loginLoading) return
        const codeRegex = /^\d{6}$/
        if (!codeRegex.test(code)) {
            toast.show({
                message: '请输入6位数字验证码',
                type: 'error',
                duration: 2000,
                position: 'top',
                offset: -20,
            })
            return
        }
        try {
            setLoginLoading(true)
            const response = await emailLogin({
                email: email,
                email_code: code,
                '2fa_code': '', // 传空字符串
            })
            console.log('[ 登录返回 ] >', response)
            if (response.extra.code === 0) {
                toast.show({
                    message: '登录成功',
                    type: 'success',
                    duration: 2000,
                    position: 'top',
                    offset: -20,
                })
            } else {
                toast.show({
                    message: response.msg || '登录失败',
                    type: 'error',
                    duration: 2000,
                    position: 'top',
                    offset: -20,
                })
            }
        } catch (error) {
            console.error('登录失败:', error)
        } finally {
            setLoginLoading(false)
        }
    }
    return (
        <View className="w-full">
            <VStack>
                <AppText className="text-[--color-text-subtle]" fontFamily="regular">
                    New Email
                </AppText>
                <Input
                    className={`mb-4 rounded-sm h-12 bg-[--color-background-primary100] mt-2 ${isFocus ? '' : 'border-0'} `}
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
                        placeholder={'请输入Email'}
                        value={email}
                        onChangeText={(text) => setEmail(text)}
                    />
                </Input>
                <HStack className="items-center gap-6">
                    <Input
                        className={`w-40 rounded-sm bg-[--color-background-primary100] ${isFocusCode ? '' : 'border-0'} `}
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
                            placeholderTextColor={
                                theme == 'dark'
                                    ? jsTheme.dark.colorTextSubtle
                                    : jsTheme.light.colorTextSubtle
                            }
                            placeholder={'请输入验证码'}
                            value={code}
                            onChangeText={(text) => setCode(text)}
                        />
                    </Input>
                    <Button
                        className="h-8 my-4 px-4 bg-[--color-background-primary100] border-1 border-cyan-800 items-center justify-center"
                        onPress={() => {
                            handleSendCode()
                        }}
                        disabled={codeLoading}
                    >
                        {codeLoading && <ButtonSpinner color={'#d9d9d9'} />}

                        <ButtonText className="text-[--color-text] text-lg">
                            {countdown > 0 ? `${countdown}s` : '发送验证码'}
                        </ButtonText>
                    </Button>
                </HStack>
                <VStack>
                    <AppText className="text-[--color-text-subtle]" fontFamily="regular">
                        Old Email
                    </AppText>
                    <Input
                        className={`mb-4 rounded-sm h-12 bg-[--color-background-primary100] mt-2 ${isFocus ? '' : 'border-0'} `}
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
                            placeholder={'请输入Email'}
                            value={email}
                            onChangeText={(text) => setEmail(text)}
                        />
                    </Input>
                </VStack>
                <Button
                    className="w-full h-14 rounded-full my-4 px-4 bg-[--color-text] items-center justify-center"
                    onPress={() => {
                        handleLogin()
                    }}
                    disabled={loginLoading}
                >
                    {loginLoading && <ButtonSpinner color={'#d9d9d9'} />}

                    <ButtonText className="text-[--color-text-high] text-lg">Login</ButtonText>
                </Button>
            </VStack>
        </View>
    )
}
export default ChangeEmail
