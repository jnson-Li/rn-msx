import { useState, useEffect, useRef } from 'react'
import { Button, ButtonText, ButtonSpinner, ButtonIcon, ButtonGroup } from '@/components/ui/button'
import { Input, InputField, HStack, VStack, InputSlot } from '@/components/ui'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import { Text, TouchableOpacity, View } from 'react-native'
import { sendEmailCode, changeEmail, getUserProfile } from '@/api/auth'
import { useToast } from '@/hooks/useToast.jsx'
import { useTranslation } from 'react-i18next'
import Icon from '@/components/Icon'
import { useNavigation } from '@react-navigation/core'
import { setUserInfo } from '@/store/slices/userslices'

// 简单的邮箱格式验证
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const codeRegex = /^\d{6}$/
const EmailEdit = () => {
    const dispatch = useDispatch()
    const navigation = useNavigation()

    const { theme, userInfo } = useSelector((state) => state.user)
    const toast = useToast()
    const { t, i18n } = useTranslation()
    const [isFocus, setIsFocus] = useState(false)
    const [emailError, setEmailError] = useState(false)
    const [isFocusCode, setIsFocusCode] = useState(false)
    const [isOldFocusCode, setIsOldFocusCode] = useState(false)
    const [newEmail, setNewEmail] = useState('')

    const [oldCode, setOldCode] = useState('')
    const [newCode, setNewCode] = useState('')
    const [loginLoading, setLoginLoading] = useState(false)
    const [newCodeLoading, setNewCodeLoading] = useState(false)
    const [oldCodeLoading, setOldCodeLoading] = useState(false)
    const [oldCountdown, setOldCountdown] = useState(0)
    const [newCountdown, setNewCountdown] = useState(0)

    const newTimerRef = useRef(null)
    const oldTimerRef = useRef(null)

    const startNewCountdown = () => {
        setNewCountdown(60)
        if (newTimerRef.current) {
            clearInterval(newTimerRef.current)
        }
        newTimerRef.current = setInterval(() => {
            setNewCountdown((prev) => {
                if (prev <= 1) {
                    clearInterval(newTimerRef.current)
                    return 0
                }
                return prev - 1
            })
        }, 1000)
    }
    const startOldCountdown = () => {
        setOldCountdown(60)
        if (oldTimerRef.current) {
            clearInterval(oldTimerRef.current)
        }
        oldTimerRef.current = setInterval(() => {
            setOldCountdown((prev) => {
                if (prev <= 1) {
                    clearInterval(oldTimerRef.current)
                    return 0
                }
                return prev - 1
            })
        }, 1000)
    }

    useEffect(() => {
        return () => {
            if (newTimerRef.current) {
                clearInterval(newTimerRef.current)
            }
            if (oldTimerRef.current) {
                clearInterval(oldTimerRef.current)
            }
        }
    }, [])

    // 发送验证码
    const handleSendCode = async (type) => {
        let email = ''
        let codeType = ''
        if (type == 'old') {
            if (oldCodeLoading) return
            email = userInfo.email
            codeType = 'change_old'
            setOldCodeLoading(true)
        } else {
            if (newCodeLoading) return
            email = newEmail
            codeType = 'change_new'
            setNewCodeLoading(true)
        }
        try {
            if (!emailRegex.test(email)) {
                setEmailError(true)
                return
            } else {
                setEmailError(false)
            }

            const response = await sendEmailCode({
                email: email,
                code_type: codeType, // 'login' 或 'register'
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
                if (type == 'old') {
                    startOldCountdown()
                } else {
                    startNewCountdown()
                }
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
        } finally {
            setNewCodeLoading(false)
            setOldCodeLoading(false)
        }
    }

    const handleBindEmail = async (values) => {
        if (!codeRegex.test(oldCode) || !codeRegex.test(newCode) || !emailRegex.test(newEmail)) {
            toast.show({
                message: t('agent_application_invalid_email'),
                type: 'error',
                duration: 2000,
                position: 'top',
                offset: -20,
            })
            return
        }
        console.log('[ type------ ] >')

        if (loginLoading) {
            return
        }
        setLoginLoading(true)
        try {
            const response = await changeEmail({
                old_email: userInfo.email,
                old_email_code: oldCode,
                new_email: newEmail,
                new_email_code: newCode,
            })

            if (response.extra.code === 0) {
                toast.show({
                    message: t('change_email_success'),
                    type: 'success',
                    duration: 2000,
                    position: 'top',
                    offset: -20,
                })
                const res = await getUserProfile()
                dispatch(setUserInfo(res.data))
                navigation.goBack()
            }
        } catch (error) {
            console.error('操作失败:', error)
            toast.show({
                message: error.message || t('change_email_error'),
                type: 'error',
                duration: 2000,
                position: 'top',
                offset: -20,
            })
        } finally {
            setLoginLoading(false)
        }
    }

    return (
        <View className="flex-1 p-4">
            <VStack className="w-full">
                <Text className="text-[--color-text]">
                    {t('change_email_step2_new_email_label')}
                </Text>
                <Input
                    className={`rounded-xl h-14 bg-[--color-background-primary50] mt-3 ${isFocus ? '' : 'border-0'} `}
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
                        placeholder={t('input_new_email_address')}
                        value={newEmail}
                        onChangeText={(text) => setNewEmail(text)}
                    />
                </Input>
                {emailError && (
                    <Text className="text-[--color-text-error] text-[12px] mt-2 ">
                        {t('bind_email_validation_format')}
                    </Text>
                )}
                <Text className="text-[--color-text] mt-10">{t('verification_new_email')}</Text>
                <HStack className="items-center gap-6">
                    <Input
                        className={`flex-1 h-14 rounded-xl mt-3 bg-[--color-background-primary50] ${isFocusCode ? '' : 'border-0'} `}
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
                            placeholder={t('input_new_email_code')}
                            value={newCode}
                            onChangeText={(text) => setNewCode(text)}
                        />

                        <InputSlot className="flex-row items-center justify-center h-full pr-3 ">
                            <Button
                                className={` ${newCountdown > 0 ? 'border-[--color-text-subtle]' : 'border-[--color-text]'} border h-10 rounded-full px-2 min-w-24 items-center justify-center`}
                                onPress={() => {
                                    handleSendCode('new')
                                }}
                                disabled={newCountdown > 0}
                            >
                                {newCodeLoading ? (
                                    <ButtonSpinner color={'#d9d9d9'} />
                                ) : (
                                    <ButtonText
                                        className={`${newCountdown > 0 ? 'text-[--color-text-subtle]' : 'text-[--color-text]'} text-[12px]`}
                                    >
                                        {newCountdown > 0
                                            ? `${t('bind_email_resend_code')}(${newCountdown}S)`
                                            : t('bind_email_send_code')}
                                    </ButtonText>
                                )}
                            </Button>
                        </InputSlot>
                    </Input>
                </HStack>
                <Text className="text-[--color-text] mt-10">{t('verification_old_email')}</Text>
                <HStack className="items-center gap-6">
                    <Input
                        className={`flex-1 rounded-xl h-14 mt-3 bg-[--color-background-primary50] ${isOldFocusCode ? '' : 'border-0'} `}
                        variant="outline"
                        size="md"
                        isDisabled={false}
                        isInvalid={false}
                        isReadOnly={false}
                        onFocus={() => setIsOldFocusCode(true)}
                        onBlur={() => setIsOldFocusCode(false)}
                    >
                        <InputField
                            className="text-[--color-text]"
                            keyboardType="numeric"
                            placeholderTextColor={
                                theme == 'dark'
                                    ? jsTheme.dark.colorTextSubtle
                                    : jsTheme.light.colorTextSubtle
                            }
                            placeholder={t('input_new_email_code')}
                            value={oldCode}
                            onChangeText={(text) => setOldCode(text)}
                        />
                        <InputSlot className="flex-row items-center justify-center h-full pr-3 ">
                            <Button
                                className={`${oldCountdown > 0 ? 'border-[--color-text-subtle]' : 'border-[--color-text]'} border px-2 min-w-24 h-10 rounded-full items-center justify-center`}
                                onPress={() => {
                                    handleSendCode('old')
                                }}
                                disabled={oldCountdown > 0}
                            >
                                {oldCodeLoading ? (
                                    <ButtonSpinner color={'#d9d9d9'} />
                                ) : (
                                    <ButtonText
                                        className={`${oldCountdown > 0 ? 'text-[--color-text-subtle]' : 'text-[--color-text]'} text-[12px]`}
                                    >
                                        {oldCountdown > 0
                                            ? `${t('bind_email_resend_code')}(${oldCountdown}S)`
                                            : t('bind_email_send_code')}
                                    </ButtonText>
                                )}
                            </Button>
                        </InputSlot>
                    </Input>
                </HStack>
                <Button
                    className="w-full h-14 mt-20 rounded-full px-4 bg-[--color-text] items-center justify-center"
                    onPress={() => {
                        handleBindEmail()
                    }}
                    disabled={loginLoading}
                >
                    {loginLoading && <ButtonSpinner color={'#d9d9d9'} />}

                    <ButtonText className="text-[--color-text-high] text-lg">
                        {t('ok_component_okline_common_confirm')}
                    </ButtonText>
                </Button>
            </VStack>
        </View>
    )
}
export default EmailEdit
