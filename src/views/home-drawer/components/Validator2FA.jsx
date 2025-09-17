import React, { useState, useEffect, useRef } from 'react'
import {
    Text,
    View,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
    FlatList,
} from 'react-native'
import { Button, ButtonText, ButtonSpinner, ButtonIcon, ButtonGroup } from '@/components/ui/button'
import { Input, InputField, HStack, VStack } from '@/components/ui'
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context'
import Icon from '@/components/Icon'
import { useSelector, useDispatch } from 'react-redux'
import { Image } from 'expo-image'
import { useNavigation } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import { useToast } from '@/hooks/useToast.jsx'

import { sendEmailCode, enable2FA, disable2FA, getUserProfile } from '@/api/auth'
const codeRegex = /^\d{6}$/

const Validator2FA = () => {
    const { theme, userInfo } = useSelector((state) => state.user)
    const toast = useToast()

    const { t, i18n } = useTranslation()
    const navigation = useNavigation()
    const [BindLoading, setBindLoading] = useState(false)
    const [emailCodeLoading, setEmailCodeLoading] = useState(false)
    const [emailCountdown, setEmailCountdown] = useState(0)
    const [currentStep, setCurrentStep] = useState(0)
    const [backupCodes, setBackupCodes] = useState([])
    const [secret, setSecret] = useState('')
    const [showBackupCodes, setShowBackupCodes] = useState(false)
    const [isOldFocusCode, setIsOldFocusCode] = useState(false)
    const [oldCode, setOldCode] = useState('')
    const [oldCodeLoading, setOldCodeLoading] = useState(false)
    const [newCountdown, setNewCountdown] = useState(0)

    const newTimerRef = useRef(null)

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

    useEffect(() => {
        return () => {
            if (newTimerRef.current) {
                clearInterval(newTimerRef.current)
            }
        }
    }, [])
    const fetchUserInfo = async () => {
        try {
            const response = await getUserProfile()
            if (response.code === 0 && response.data) {
                setUserInfo(response.data)
            }
        } catch (error) {
            console.error('获取用户信息失败:', error)
        }
    }

    // 判断是否为开启模式
    const isEnableMode = !userInfo?.two_fa_enabled

    // 发送邮箱验证码
    const handleSendEmailCode = async () => {
        if (oldCodeLoading) {
            return
        }
        setOldCodeLoading(true)
        try {
            const response = await sendEmailCode({
                email: userInfo.email,
                code_type: '2fa_enable',
            })

            if (response.extra.code == 0) {
                toast.show({
                    message: '验证码已发送，请查收邮箱',
                    type: 'success',
                    duration: 2000,
                    position: 'top',
                    offset: -20,
                })
                startNewCountdown()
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
                message: '发送验证码失败,请稍后重试',
                type: 'error',
                duration: 2000,
                position: 'top',
                offset: -20,
            })
        } finally {
            setOldCodeLoading(false)
        }
    }

    // 提交表单
    const handleBindEmail = async () => {
        if (!codeRegex.test(oldCode)) {
            toast.show({
                message: '请输入正确的验证码格式',
                type: 'error',
                duration: 2000,
                position: 'top',
                offset: -20,
            })
            return
        }
        console.log('[ type------ ] >')
        if (BindLoading) {
            return
        }
        setBindLoading(true)
        try {
            const response = await enable2FA({
                email_code: oldCode,
            })
            console.log('[ response.data ] >', response.data)
            if (response.extra.code == 0 && response.data) {
                // 保存返回的数据
                setSecret(response.data.secret)
                navigation.navigate('Bind2FA', response.data)
            } else {
                toast.show({
                    message: response.msg || '开启失败',
                    type: 'error',
                    duration: 2000,
                    position: 'top',
                    offset: -20,
                })
            }

            //  else {
            //     // 关闭2FA
            //     const response = await disable2FA({
            //         email_code: values.email_code,
            //         '2fa_code': values.two_fa_code,
            //     })

            //     if (response.code === 200 || response.code === 0) {
            //         message.success('2FA关闭成功')
            //         form.resetFields()
            //         onSuccess && onSuccess()
            //         onClose()
            //     } else {
            //         message.error(response.msg || '关闭失败')
            //     }
            // }
        } catch (error) {
            console.error('操作失败:', error)
            toast.show({
                message: '开启失败,请稍后重试',
                type: 'error',
                duration: 2000,
                position: 'top',
                offset: -20,
            })
        } finally {
            setBindLoading(false)
        }
    }

    // 复制备份码
    // const copyBackupCodes = () => {
    //     const codesText = backupCodes.join('\n')
    //     navigator.clipboard
    //         .writeText(codesText)
    //         .then(() => {
    //             message.success('备份码已复制到剪贴板')
    //         })
    //         .catch(() => {
    //             message.error('复制失败')
    //         })
    // }

    // 完成设置
    const handleComplete = () => {
        setShowBackupCodes(true)
    }

    return (
        <SafeAreaView className="w-full h-full p-4">
            <HStack className="w-full bg-[--bg-color] items-center justify-end ">
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Icon size={22} className=" text-[--color-text]" icon="&#xe63e;" />
                </TouchableOpacity>
            </HStack>
            <VStack className="w-full h-full mt-8">
                <Text className="text-[26px] font-[600] text-[--color-text]">
                    无惧风险，身份验证App为您保驾护航
                </Text>
                <Text className="text-[16px] font-[400] text-[--color-text] mt-8">
                    使用邮箱验证码绑定身份验证App
                </Text>
                <HStack className="items-center gap-6 mt-8">
                    <Input
                        className={`flex-1 rounded-sm bg-[--color-background-primary100] ${isOldFocusCode ? '' : 'border-0'} `}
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
                            placeholder={'请输入邮箱验证码'}
                            value={oldCode}
                            onChangeText={(text) => setOldCode(text)}
                        />
                    </Input>
                    <Button
                        className="h-8 my-4 px-4 min-w-36 bg-[--color-background-primary100] border-1 border-cyan-800 items-center justify-center"
                        onPress={() => {
                            handleSendEmailCode()
                        }}
                        disabled={oldCodeLoading}
                    >
                        {oldCodeLoading && <ButtonSpinner color={'#d9d9d9'} />}

                        <ButtonText className="text-[--color-text-blue]">
                            {newCountdown > 0 ? `${newCountdown}s` : '发送验证码'}
                        </ButtonText>
                    </Button>
                </HStack>
                <Button
                    style={{
                        position: 'absolute',
                        bottom: 150,
                    }}
                    className="w-full h-14 mt-20 rounded-full px-4 bg-[--color-text] items-center justify-center"
                    onPress={() => {
                        handleBindEmail()
                        // navigation.navigate('Bind2FA')
                    }}
                    disabled={BindLoading}
                >
                    {BindLoading && <ButtonSpinner color={'#d9d9d9'} />}

                    <ButtonText className="text-[--color-text-high] text-lg">
                        绑定身份验证App
                    </ButtonText>
                </Button>
            </VStack>
        </SafeAreaView>
    )
}

export default Validator2FA
