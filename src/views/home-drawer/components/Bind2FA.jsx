import React, { useState, useEffect, use } from 'react'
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
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context'
import Icon from '@/components/Icon'
import { useSelector, useDispatch } from 'react-redux'
import { Image } from 'expo-image'
import { useNavigation } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import QRCode from 'react-native-qrcode-svg'
import iconbg from '../../../../assets/iconbg.png'

import { sendEmailCode, enable2FA, disable2FA, getUserProfile } from '@/api/auth'
const codeRegex = /^\d{6}$/

const Bind2FA = ({ route, qr_code, secret }) => {
    // const { qr_code, secret } = route.params
    // console.log('[ route.params ] >', route.params)
    const { t, i18n } = useTranslation()

    const [step, setStep] = useState(1)
    const [show2FAModal, setShow2FAModal] = useState(false)
    const [step2Loading, setStep2Loading] = useState(false)
    useEffect(() => {
        // generateQRCode()
    }, [])

    return (
        <View className="flex-1">
            {step == 1 && (
                <VStack className="mt-4">
                    <Text className="text-[--color-text-subtle] text-[18px] font-bold">1/2</Text>
                    <Text className="text-[--color-text] text-[18px] font-bold mt-4">
                        下载身份验证App
                    </Text>
                    <Text className="text-[--color-text-weak] mt-4">
                        请下载 Google/Microsoft 验证器，或自行搜索添加
                    </Text>
                    <Button
                        className="w-full h-14 mt-40 rounded-full bg-[--color-text] items-center justify-center"
                        onPress={() => {
                            setStep(2)
                        }}
                    >
                        <ButtonText className="text-[--color-text-high] text-lg">确定</ButtonText>
                    </Button>
                </VStack>
            )}
            {step == 2 && (
                <VStack className="mt-4">
                    <VStack className="w-full">
                        <Text className="text-[--color-text-subtle] text-2xl font-bold">2/2</Text>
                        <Text className="text-[--color-text] text-[18px] font-medium mt-4">
                            绑定身份验证 App
                        </Text>
                        <Text className="text-[--color-text-weak] mt-4">
                            使用身份验证 App
                            扫描以下二维码或输入密钥完成绑定设置，之后返回此处继续操作。
                        </Text>
                    </VStack>
                    <HStack className="items-center justify-center w-full my-4 ">
                        <View className="w-40 h-40 p-2 bg-[#555] rounded-md">
                            {qr_code != '' && (
                                <QRCode
                                    value={qr_code}
                                    size={150}
                                    style={{ height: '88px', width: '88px' }}
                                    level="M"
                                />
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
                        <Text className="text-[--color-text]">{secret}</Text>
                        <TouchableOpacity className="px-4 py-2  bg-[--color-background-primary100] rounded-full ">
                            <Text className="text-[--color-text]">复制</Text>
                        </TouchableOpacity>
                    </HStack>
                    <Button
                        className="w-full h-14 mt-20 rounded-full px-4 bg-[--color-text] items-center justify-center"
                        onPress={() => {
                            handleBindEmail()
                        }}
                        disabled={step2Loading}
                    >
                        {step2Loading && <ButtonSpinner color={'#d9d9d9'} />}

                        <ButtonText className="text-[--color-text-high] text-lg">确定</ButtonText>
                    </Button>
                </VStack>
            )}

            <Modal
                isOpen={show2FAModal}
                onClose={() => {
                    setShow2FAModal(false)
                }}
                size="md"
            >
                <ModalBackdrop className="bg-[--color-background-primary50]" />
                <ModalContent className="bg-[--bg-color]">
                    <ModalHeader>
                        <Heading size="md" className="text-[--color-text]">
                            {t('no_permission')}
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
                            {t('common_permission_photograph')}
                        </Text>
                    </ModalBody>
                    <ModalFooter>
                        <Button
                            variant="outline"
                            action="secondary"
                            onPress={() => {
                                setShow2FAModal(false)
                            }}
                        >
                            <ButtonText>{t('colisting_general_btn_cancel')}</ButtonText>
                        </Button>
                        <Button
                            onPress={() => {
                                setShow2FAModal()
                            }}
                        >
                            <ButtonText>确认</ButtonText>
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </View>
    )
}

export default Bind2FA
