import { useState, useEffect } from 'react'
import { getAuth, onAuthStateChanged, signInWithPhoneNumber } from '@react-native-firebase/auth'
import { Button, ButtonText, ButtonSpinner, ButtonIcon, ButtonGroup } from '@/components/ui/button'
import { Input, InputField, HStack, VStack } from '@/components/ui'
import { Card } from '@/components/ui/card'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import { Text, View } from 'react-native'
import { sendEmailCode, emailLogin, getUserProfile } from '@/api/auth'
import { useToast } from '@/hooks/useToast.jsx'
import { useTranslation } from 'react-i18next'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { setUserInfo, setIsLoggedIn } from '@/store/slices/userslices'
import { Image } from 'expo-image'
import iconbg from '../../../assets/icon.png'
const Login = () => {
    // If null, no SMS has been sent
    const [isFocus, setIsFocus] = useState(false)
    const [isFocusCode, setIsFocusCode] = useState(false)
    const theme = useSelector((state) => state.user.theme)
    const [email, setEmail] = useState('')
    const toast = useToast()
    const { t, i18n } = useTranslation()
    const dispatch = useDispatch()

    // verification code (OTP - One-Time-Passcode)
    const [code, setCode] = useState('')
    const [loginLoading, setLoginLoading] = useState(false)
    const [codeLoading, setCodeLoading] = useState(false)
    const [countdown, setCountdown] = useState(0)

    // 发送验证码
    const handleSendCode = async () => {
        if (codeLoading) return
        try {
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
            if (response.extra.code === 0 && response.data.token) {
                toast.show({
                    message: '登录成功',
                    type: 'success',
                    duration: 2000,
                    position: 'top',
                    offset: -20,
                })
                storeData(response.data.token)
            } else {
                toast.show({
                    message: response.msg || '登录失败,请稍后再试',
                    type: 'error',
                    duration: 2000,
                    position: 'top',
                    offset: -20,
                })
            }
        } catch (error) {
            toast.show({
                message: response.msg || '登录失败,请稍后再试',
                type: 'error',
                duration: 2000,
                position: 'top',
                offset: -20,
            })
            console.error('登录失败:', error)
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
        } catch (e) {
            // saving error
            console.error('保存token失败:', e)
        }
    }
    return (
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
                <Text className="text-[--color-text] text-[24px] mt-6 font-bold">最全RWA</Text>
                <Text className="text-[--color-text-weak] mt-6 text-lg">
                    交易多达 178 个RWA & 62 个合约
                </Text>
                <Text className="text-[--color-text-weak] mt-6 ">
                    无需注册，使用邮箱验证码即刻登录
                </Text>
            </VStack>

            <VStack className="w-full rounded-2xl bg-[--bg-color] border-[--color-border-line] border p-4 ">
                <Text className="text-[--color-text]">Email</Text>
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
                        className={`flex-1 rounded-sm bg-[--color-background-primary100] ${isFocusCode ? '' : 'border-0'} `}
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
                            placeholder={'请输入验证码'}
                            value={code}
                            onChangeText={(text) => setCode(text)}
                        />
                    </Input>
                    <Button
                        className="h-8 my-4 min-w-36 px-4 bg-[--color-background-primary100] border-1 border-cyan-800 items-center justify-center"
                        onPress={() => {
                            handleSendCode()
                        }}
                        disabled={codeLoading}
                    >
                        {codeLoading ? (
                            <ButtonSpinner color={'#d9d9d9'} />
                        ) : (
                            <ButtonText className="text-[--color-text-blue]">
                                {countdown > 0 ? `${countdown}s` : '发送验证码'}
                            </ButtonText>
                        )}
                    </Button>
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

                <ButtonText className="text-[--color-text-high] text-lg">Login</ButtonText>
            </Button>
        </View>
    )
}
export default Login
