import { useState, useEffect, useRef } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'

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
    Keyboard,
    Platform,
    ScrollView,
    KeyboardAvoidingView,
} from 'react-native'
import { useToast } from '@/hooks/useToast.jsx'
import { useTranslation } from 'react-i18next'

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
    const [MACCodeModal, setMACCodeModal] = useState(false)
    const { theme, loginOrRegister } = useSelector((state) => state.user)

    const toast = useToast()
    const { t, i18n } = useTranslation()
    const dispatch = useDispatch()

    const navigation = useNavigation()
    const redirectTo = route?.params?.stack || null
    const [confirmSendModule, setConfirmSendModule] = useState(false)
    const [PrivacyProtectionModule, setPrivacyProtectionModule] = useState(false)

    const confirmSendModuleClose = () => {
        setConfirmSendModule(false)
    }
    const PrivacyProtectionClose = () => {
        setPrivacyProtectionModule(false)
    }

    const getDeviceId = () => {
        if (Platform.OS === 'android') {
            return `${Device.brand}_${Device.deviceName}:${v4()}`
        } else {
            return `${Device.brand}_${Device.modelName}:${v4()}`
        }
    }

    return (
        <SafeAreaView edges={['top', 'bottom']} className="flex-1 p-4 bg-[--bg-color]">
            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ flexGrow: 1, paddingBottom: 120 }}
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
                </ScrollView>
            </KeyboardAvoidingView>
            <HStack
                className="flex-wrap items-center justify-center w-full"
                style={{
                    position: 'absolute',
                    left: 16,
                    right: 16,
                    bottom: 50,
                }}
            >
                <Text className="text-[--color-text-weak] text-[12px]">{t('login_foot_tip1')}</Text>
                <TouchableOpacity onPress={() => setConfirmSendModule(true)}>
                    <Text className="text-[--color-text] text-[12px]">{t('login_foot_tip2')}</Text>
                </TouchableOpacity>
                <Text className="text-[--color-text-weak] text-[12px]">{t('login_foot_tip3')}</Text>
                <TouchableOpacity onPress={() => setPrivacyProtectionModule(true)}>
                    <Text className="text-[--color-text] text-[12px]">{t('login_foot_tip4')}</Text>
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
