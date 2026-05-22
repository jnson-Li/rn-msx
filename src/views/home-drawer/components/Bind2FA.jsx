import React, { useState, useEffect, useRef } from 'react'
import {
    Text,
    View,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
    FlatList,
} from 'react-native'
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
import { Button, ButtonText, ButtonSpinner, ButtonIcon, ButtonGroup } from '@/components/ui/button'
import { Input, InputField, HStack, VStack } from '@/components/ui'
import useCopyText from '@/hooks/useCopyText'
import Icon from '@/components/Icon'
import { useSelector, useDispatch } from 'react-redux'
import { Image } from 'expo-image'
import { useNavigation } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import QRCode from 'react-native-qrcode-svg'
import LottieView from 'lottie-react-native'
import iconbg from '../../../../assets/iconbg.png'
import VerificationCodeInput from '@/components/VerificationCodeInput'
import { sendEmailCode, enable2FA, disable2FA, setup2FA, getUserProfile } from '@/api/auth'
import { useToast } from '@/hooks/useToast.jsx'
import { obfuscateEmail } from '@/utils/utils'
import { setUserInfo } from '@/store/slices/userslices'
import AlignAndroidText from '@/components/AlignAndroidText'
import finishSmallDark from '@/assets/lottie/finish/small/finish_small_dark.json'
import finishSmallLight from '@/assets/lottie/finish/small/finish_small_light.json'

const codeRegex = /^\d{6}$/

const Bind2FA = () => {
    const { t, i18n } = useTranslation()
    const { theme, userInfo } = useSelector((state) => state.user)
    const [BindLoading, setBindLoading] = useState(false)
    const [secret, setSecret] = useState()
    const navigation = useNavigation()
    const { copyToClipboard } = useCopyText()
    const dispatch = useDispatch()

    const [step, setStep] = useState(1)
    const [show2FAModal, setShow2FAModal] = useState(false)
    const [emailCodeModal, setEmailCodeModal] = useState(false)
    const [step2Loading, setStep2Loading] = useState(false)
    const [codeLoading, setCodeLoading] = useState(false)
    const [emailCodeError, setEmailCodeError] = useState(false)
    const [codeError2FA, setCodeError2FA] = useState(false)
    const [newCountdown, setNewCountdown] = useState(0)
    const [emailCode, setEmailCode] = useState('')
    const [code2FA, setCode2FA] = useState('')
    const [firstMAC, setFirstMAC] = useState(false)

    const newTimerRef = useRef(null)
    const successAnimationRef = useRef(null)
    const toast = useToast()
    const successAnimationSource = theme === 'dark' ? finishSmallDark : finishSmallLight

    const getCodeValue = (value) => {
        setEmailCode(value)
    }
    const get2FACodeValue = (value) => {
        setCode2FA(value)
    }
    console.log('[ code2FA ] >', code2FA)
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
    console.log('[ userInfo ] >', userInfo)

    // 发送邮箱验证码
    const handleSendEmailCode = async () => {
        if (codeLoading) {
            return
        }
        setCodeLoading(true)
        try {
            const response = await sendEmailCode({
                email: userInfo.email,
                code_type: '2fa_enable',
            })

            if (response.extra.code == 0) {
                startNewCountdown()
                setEmailCodeModal(true)
                setFirstMAC(true)
            } else {
                toast.show({
                    message: t('change_email_error_send_failed'),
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
            setCodeLoading(false)
        }
    }

    // 邮箱验证
    const handleBindEmail = async () => {
        if (!codeRegex.test(emailCode)) {
            setEmailCodeError(true)
            return
        }
        console.log('[ type------ ] >')
        if (BindLoading) {
            return
        }
        setBindLoading(true)
        try {
            const response = await setup2FA({
                email_code: emailCode,
                type: userInfo?.two_fa_enabled ? 'rebind' : '',
            })
            console.log('[ response.data ] >', response)
            if (response.extra.code == 0 && response.data) {
                // 保存返回的数据
                setSecret(response.data)
                setStep(2)
                setEmailCodeModal(false)
            } else if (response.extra.code == 4101) {
                setEmailCodeError(true)
            }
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

    const fetchUserInfo = async () => {
        try {
            const response = await getUserProfile()
            if (response.code === 0 && response.data) {
                dispatch(setUserInfo(res.data))
            }
        } catch (error) {
            console.error('获取用户信息失败:', error)
        }
    }

    const verification2FA = async () => {
        setShow2FAModal(true)

        if (!codeRegex.test(code2FA)) {
            setCodeError2FA(true)
            return
        } else {
            setCodeError2FA(false)
        }
        console.log('[ type------ ] >')
        if (BindLoading) {
            return
        }
        setBindLoading(true)
        try {
            const response = await enable2FA({
                '2fa_code': code2FA,
                type: userInfo?.two_fa_enabled ? 'rebind' : '',
            })
            console.log('[ 2fa码返回 ] >', response)
            if (response.extra.code == 0) {
                setStep(3)
                setShow2FAModal(false)
                fetchUserInfo()
            } else if (response.extra.code == 4108) {
                setCodeError2FA(true)
            }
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

    useEffect(() => {
        if (step !== 3) return
        successAnimationRef.current?.play()
    }, [step, successAnimationSource])

    return (
        <View className="flex-1 p-4 ">
            {step == 1 && (
                <VStack className="flex-1 mt-4 ">
                    <Text className="text-[--color-text-subtle] text-[18px] font-bold">1/2</Text>
                    <Text className="text-[--color-text] text-[18px] font-bold mt-4">
                        {t('download_the_identity_verification_app')}
                    </Text>
                    <Text className="text-[--color-text-weak] mt-4">
                        {t('download_the_identity_verification_app_tip1')}
                    </Text>
                    <View className="items-center justify-center flex-1 ">
                        <Button
                            className="w-full h-14  rounded-full bg-[--color-text] items-center justify-center"
                            onPress={() => {
                                handleSendEmailCode()
                            }}
                            disabled={codeLoading}
                        >
                            {codeLoading && <ButtonSpinner color={'#d9d9d9'} />}

                            <ButtonText className="text-[--color-text-high] text-lg">
                                {t('download_the_identity_verification_app_confirm')}
                            </ButtonText>
                        </Button>
                    </View>
                </VStack>
            )}
            {step == 2 && (
                <VStack className="mt-4">
                    <VStack className="w-full">
                        <Text className="text-[--color-text-subtle] text-2xl font-bold">2/2</Text>
                        <Text className="text-[--color-text] text-[18px] font-medium mt-4">
                            {t('bind_the_identity_verification_app')}
                        </Text>
                        <Text className="text-[--color-text-weak] mt-4">
                            {t('bind_the_identity_verification_app_tip1')}
                            {t('bind_the_identity_verification_app_tip2')}
                        </Text>
                    </VStack>
                    <HStack className="items-center justify-center w-full my-8 ">
                        <View className="w-40 h-40 p-2 rounded-md">
                            {secret?.qr_code != '' && (
                                <HStack
                                    className=" items-center justify-center bg-[--color-text]"
                                    style={{ height: 152, width: 152 }}
                                >
                                    <QRCode value={secret?.qr_code} size={150} level="M" />
                                </HStack>
                            )}
                            <Image
                                source={iconbg}
                                style={{
                                    width: 30,
                                    height: 30,
                                    borderRadius: 4,
                                    position: 'absolute',
                                    top: '50%',
                                    left: '50%',
                                    transform: [{ translateX: 6 }, { translateY: 6 }],
                                }}
                                contentFit="contain"
                            />
                        </View>
                    </HStack>

                    <HStack className="items-center justify-between px-2 py-4">
                        <Text className="text-[--color-text] w-2/3 ">{secret?.secret}</Text>
                        <TouchableOpacity
                            onPress={() => copyToClipboard(secret?.secret)}
                            className="px-4 py-2  bg-[--color-background-primary100] rounded-full "
                        >
                            <Text className="text-[--color-text]">
                                {t('colisting_share_btn_copy_link')}
                            </Text>
                        </TouchableOpacity>
                    </HStack>
                    <Button
                        className="w-full h-14 mt-20 rounded-full px-4 bg-[--color-text] items-center justify-center"
                        onPress={() => {
                            setShow2FAModal(true)
                        }}
                        disabled={step2Loading}
                    >
                        {step2Loading && <ButtonSpinner color={'#d9d9d9'} />}

                        <ButtonText className="text-[--color-text-high] text-lg">
                            {t('bind_the_identity_verification_app_confirm')}
                        </ButtonText>
                    </Button>
                </VStack>
            )}

            {step == 3 && (
                <VStack className="items-center justify-center mt-8 ">
                    <HStack className="items-center justify-center w-full ">
                        <LottieView
                            ref={successAnimationRef}
                            source={successAnimationSource}
                            style={{
                                width: 80,
                                height: 80,
                            }}
                            resizeMode="contain"
                            autoPlay={false}
                            loop={false}
                        />
                    </HStack>
                    <Text className="text-[--color-text] text-[18px] font-bold mt-4">
                        {t('bind_the_identity_verification_app_success')}
                    </Text>
                    <Text className="text-[--color-text-weak] mt-4">
                        {t('bind_the_identity_verification_app_success_tip1')}
                    </Text>
                    <Button
                        className="w-full h-14 mt-40 rounded-full bg-[--color-text] items-center justify-center"
                        onPress={() => {
                            navigation.goBack()
                        }}
                    >
                        <ButtonText className="text-[--color-text-high] text-lg">
                            {t('ok_component_okline_common_confirm')}
                        </ButtonText>
                    </Button>
                </VStack>
            )}

            <Modal
                isOpen={emailCodeModal}
                onClose={() => {
                    setEmailCodeModal(false)
                }}
                size="md"
                avoidKeyboard
            >
                <ModalBackdrop className="bg-[#222]" />
                <ModalContent className="bg-[--bg-color] border-0 rounded-2xl">
                    <ModalHeader>
                        <Heading size="md" className="text-[--color-text]">
                            {t('change_email_step1_title')}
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
                        <Text className="text-[--color-text-weak] text-[14px] ">
                            {t('input_email_code1')} {obfuscateEmail(userInfo?.email)}
                            {t('input_email_code1')}
                        </Text>
                        <VerificationCodeInput getCodeValue={getCodeValue} />
                        <HStack className="items-center justify-between">
                            {emailCodeError ? (
                                <Text className="text-[--color-text-error] text-[12px]">
                                    {t('verification_code_error')}
                                </Text>
                            ) : (
                                <View></View>
                            )}

                            <Button
                                className={` rounded-full p-0 items-center justify-center`}
                                onPress={() => {
                                    handleSendEmailCode()
                                }}
                                disabled={newCountdown > 0}
                            >
                                {codeLoading ? (
                                    <ButtonSpinner color={'#d9d9d9'} />
                                ) : (
                                    <AlignAndroidText
                                        fontWeight="medium"
                                        className={`${newCountdown > 0 ? 'text-[--color-text-subtle]' : 'text-[--color-text]'} text-[12px]`}
                                    >
                                        {newCountdown > 0
                                            ? `${t('login_code_time') + newCountdown}S`
                                            : !firstMAC
                                              ? t('bind_email_send_code')
                                              : t('bind_email_resend_code')}
                                    </AlignAndroidText>
                                )}
                            </Button>
                        </HStack>
                    </ModalBody>
                    <ModalFooter className="items-center justify-end gap-6 ">
                        <Button
                            className="items-center min-w-20 justify-center h-10 px-2 border-[--color-border-line] border rounded-full "
                            onPress={() => {
                                setEmailCodeModal(false)
                            }}
                        >
                            <AlignAndroidText className="text-[--color-text] text-[14px]">
                                {t('colisting_general_btn_cancel')}
                            </AlignAndroidText>
                        </Button>
                        <Button
                            className=" h-10  rounded-full min-w-20 px-2 bg-[--color-text] items-center justify-center"
                            onPress={() => {
                                handleBindEmail()
                            }}
                            disabled={BindLoading}
                        >
                            {BindLoading ? (
                                <ButtonSpinner color={'#d9d9d9'} />
                            ) : (
                                <AlignAndroidText className="text-[--color-text-high] text-[14px]">
                                    {t('ok_component_okline_common_confirm')}
                                </AlignAndroidText>
                            )}
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
            <Modal
                isOpen={show2FAModal}
                onClose={() => {
                    setShow2FAModal(false)
                }}
                size="md"
                avoidKeyboard
            >
                <ModalBackdrop className="bg-[#222]" />
                <ModalContent className="bg-[--bg-color] rounded-2xl border-0">
                    <ModalHeader>
                        <Heading size="md" className="text-[--color-text]">
                            {t('verification_bind_the_identity')}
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
                            {t('input_verification_code_the_identity')}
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
                                verification2FA()
                            }}
                            disabled={step2Loading}
                        >
                            {step2Loading ? (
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
    )
}

export default Bind2FA
