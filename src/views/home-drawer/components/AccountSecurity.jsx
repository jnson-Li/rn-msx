import { useState, useEffect } from 'react'
import { Button, ButtonText, ButtonSpinner, ButtonIcon, ButtonGroup } from '@/components/ui/button'
import { Input, InputField, HStack, VStack } from '@/components/ui'
import { Card } from '@/components/ui/card'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import { Text, TouchableOpacity, View } from 'react-native'
import { sendEmailCode, emailLogin } from '@/api/auth'
import { useToast } from '@/hooks/useToast.jsx'
import { useTranslation } from 'react-i18next'
import AsyncStorage from '@react-native-async-storage/async-storage'
import TouchableSwitch from '@/components/TouchableSwitch'
import { setBiometricIdentification, setValidatorApp, clearUser } from '@/store/slices/userslices'
import Icon from '@/components/Icon'
import { useNavigation } from '@react-navigation/core'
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
import { useLocalAuth } from '@/hooks/useLocalAuth'
import RightIcon from '@/assets/icon/RightIcon'
import NotIcon from '@/assets/icon/NotIcon'
import BottomDrawer from '../../../components/BottomDrawer'
import { obfuscateEmail } from '@/utils/utils'
import AlignAndroidText from '@/components/AlignAndroidText'

const AccountSecurity = () => {
    const { t, i18n } = useTranslation()

    const { theme, validatorApp, userInfo } = useSelector((state) => state.user)
    const dispatch = useDispatch()
    const navigation = useNavigation()
    const [showModal, setShowModal] = useState(false)
    const [emailModal, setEmailModal] = useState(false)
    const [logOutModal, setLogOutModal] = useState(false)

    const aonfirmActivation = () => {
        setShowModal(false)
        dispatch(setBiometricIdentification(true))
    }
    // console.log('[ userInfo ] >', userInfo)
    // const onSwitchChange = (isOpen) => {
    //     console.log('[ isOpen ] >', isOpen)
    //     if (!isOpen) {
    //         setShowModal(true)
    //     } else {
    //         dispatch(setBiometricIdentification(false))
    //     }
    // }
    const logOut = async () => {
        dispatch(clearUser())
        await AsyncStorage.removeItem('token')
        navigation.reset({
            index: 0,
            routes: [{ name: 'Login' }],
        })
    }
    return (
        <View className="w-full h-full p-4">
            <VStack className="flex-1">
                {/* <HStack className="w-full rounded-2xl h-14 items-center justify-between border-[--color-border-line] border px-4 ">
                    <Text>通行密钥（生物识别）</Text>
                    <TouchableSwitch
                        containerWidth={50}
                        containerHeight={24}
                        toggleSize={22}
                        travelDistance={27}
                        isChecked={biometricIdentification}
                        onToggle={onSwitchChange}
                    ></TouchableSwitch>
                </HStack> */}
                {/* <TouchableOpacity
                    onPress={() => navigation.push('Validator2FA')}
                    className="w-full mt-6 rounded-2xl h-14 flex-row items-center justify-between border-[--color-border-line] border px-4"
                >
                    <Icon size={20} className="text-[--color-text]" icon="&#xe657;" />
                </TouchableOpacity> */}
                <Text className="text-[--color-text] text-[20px] font-medium ">
                    {t('security_center_title')}
                </Text>

                <VStack className="w-full mt-4 rounded-2xl  items-start  border-[--color-border-line] border p-4">
                    <HStack className="items-center gap-2">
                        {userInfo?.two_fa_enabled ? (
                            <RightIcon />
                        ) : (
                            <Icon
                                size={16}
                                style={{
                                    color:
                                        theme == 'dark' ? 'rgba(255, 255, 255, 0.30)' : '#D9D9D9',
                                }}
                                icon="&#xe66e;"
                            />
                        )}
                        <Text className="text-[--color-text]">
                            {t('security_authenticator_app')}
                        </Text>
                    </HStack>
                    {/* <HStack className="items-center h-10 gap-2 ">
                        {isKyc ? (
                            <RightIcon />
                        ) : (
                            <View style={{ paddingLeft: 2 }}>
                                <NotIcon />
                            </View>
                        )}
                        <Text className="text-[--color-text]">
                            {t('security_kyc_verification')}
                        </Text>
                    </HStack> */}
                </VStack>
                <Text className="text-[--color-text] text-[20px] font-medium mt-6">
                    {t('security_center_2fa_title')}
                </Text>

                <VStack className="w-full  rounded-2xl items-start mt-4 h-48 border-[--color-border-line] border">
                    <TouchableOpacity
                        onPress={() => setEmailModal(true)}
                        className="items-center flex-row h-1/2 justify-between px-4  w-full border-[--color-border-line] border-b "
                    >
                        <VStack className="items-start justify-center w-5/6 gap-2 ">
                            <Text className="text-[--color-text] font-medium">
                                {t('security_email_verification')}
                            </Text>
                            <Text className="text-[--color-text-weak]">
                                {t('security_email_protection_desc')}
                            </Text>
                        </VStack>
                        <Icon size={20} className="text-[--color-text-weak]" icon="&#xe657;" />
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => navigation.push('Bind2FA')}
                        className="flex-row items-center justify-between w-full px-4 h-1/2"
                    >
                        <VStack className="items-start w-5/6 gap-2">
                            <Text className="text-[--color-text] font-medium ">
                                {t('security_authenticator_app')}
                            </Text>
                            <Text className="text-[--color-text-weak]">
                                {t('security_authenticator_protection_desc')}
                            </Text>
                        </VStack>
                        <Icon size={20} className="text-[--color-text-weak]" icon="&#xe657;" />
                    </TouchableOpacity>
                </VStack>

                <TouchableOpacity
                    onPress={() => {
                        setLogOutModal(true)
                    }}
                    style={{
                        position: 'absolute',
                        bottom: 50,
                        width: '100%',
                    }}
                >
                    <Text className="text-[--color-text-error] w-full text-center text-[12px]">
                        {t('log_out')}
                    </Text>
                </TouchableOpacity>
            </VStack>
            <BottomDrawer
                title={t('change_email_address')}
                isOpen={emailModal}
                snapPoints={40}
                close={() => {
                    setEmailModal(false)
                }}
            >
                <HStack className="items-center justify-between gap-2">
                    <Text className="text-[--color-text]">{t('email_binding')}：</Text>
                    <Text className="text-[--color-text]">{obfuscateEmail(userInfo?.email)}</Text>
                </HStack>
                <Button
                    className=" h-12 mt-20 rounded-full px-6 bg-[--color-text] items-center justify-center"
                    onPress={() => {
                        setEmailModal(false)

                        navigation.push('EmailEdit')
                    }}
                >
                    <ButtonText className="text-[--color-text-high] text-[14px]">
                        {t('change_email_address')}
                    </ButtonText>
                </Button>
            </BottomDrawer>
            <Modal
                isOpen={logOutModal}
                onClose={() => {
                    setLogOutModal(false)
                }}
                size="md"
            >
                <ModalBackdrop className="bg-[#222]" />
                <ModalContent className="bg-[--bg-color] border-0">
                    <ModalHeader>
                        <Heading size="md" className="text-[--color-text]">
                            {t('log_out')}
                        </Heading>
                        <ModalCloseButton>
                            <GUIcon
                                as={CloseIcon}
                                size="md"
                                className="stroke-background-400 group-[:hover]/modal-close-button:stroke-background-700 group-[:active]/modal-close-button:stroke-background-900 group-[:focus-visible]/modal-close-button:stroke-background-900"
                            />
                        </ModalCloseButton>
                    </ModalHeader>
                    <ModalBody className="py-6">
                        <Text className="text-[--color-text] font-bold text-[18px] ">
                            {t('log_out_tip')}
                        </Text>
                    </ModalBody>
                    <ModalFooter>
                        <Button
                            onPress={() => {
                                setLogOutModal(false)
                            }}
                        >
                            <ButtonText>{t('colisting_general_btn_cancel')}</ButtonText>
                        </Button>
                        <Button
                            className="ml-2 border rounded-full"
                            onPress={() => {
                                logOut()
                            }}
                        >
                            <ButtonText className="text-[--color-text-error]">
                                {t('ok_component_okline_common_confirm')}
                            </ButtonText>
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
            <Modal
                isOpen={showModal}
                onClose={() => {
                    setShowModal(false)
                }}
                size="md"
            >
                <ModalBackdrop className="bg-[#222]" />
                <ModalContent className="bg-[--bg-color] border-0">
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
                                setShowModal(false)
                            }}
                        >
                            <ButtonText>{t('colisting_general_btn_cancel')}</ButtonText>
                        </Button>
                        <Button
                            onPress={() => {
                                aonfirmActivation()
                            }}
                        >
                            <ButtonText>{t('commonall_filter_btn_apply')}</ButtonText>
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </View>
    )
}
export default AccountSecurity
