import { View, Pressable } from 'react-native'
import { useNavigation } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { HStack, VStack } from '@/components/ui'
import { Modal, ModalBackdrop, ModalContent, ModalBody, ModalFooter } from '@/components/ui/modal'
import { Button, ButtonText } from '@/components/ui/button'
import Icon from '@/components/Icon'
import translations from '@/views/login/components/code-info'
import AlignAndroidText from '@/components/AlignAndroidText'
import AppText from '@/components/AppText'
import { useEffect } from 'react'
import { getUserProfile } from '@/api/auth'
import { setUserInfo } from '@/store/slices/userslices'
import { useDispatch, useSelector } from 'react-redux'

const SafetyCenter = () => {
    const { t, i18n } = useTranslation()
    const navigation = useNavigation()
    const { userInfo } = useSelector((state) => state.user)
    const currentLang = i18n.language || 'en'
    const t_local = translations[currentLang] || translations.en
    const dispatch = useDispatch()
    const [changePwdNoticeOpen, setChangePwdNoticeOpen] = useState(false)

    const handleChangeLoginPassword = () => {
        setChangePwdNoticeOpen(true)
    }

    const handleConfirmChangeLoginPassword = () => {
        setChangePwdNoticeOpen(false)
        navigation.push('VerificationCode', { type: 'change' })
    }

    const googleverificationHandler = () => {
        if (userInfo?.two_fa_enabled) {
            navigation.push('UnbindGoogleVerification')
        } else {
            navigation.push('GoogleVerification')
        }
    }

    const handleLogout = async () => {
        const res = await getUserProfile()
        dispatch(setUserInfo(res.data))
    }

    useEffect(() => {
        handleLogout()
    }, [])

    return (
        <View className="flex-1 bg-[--bg-color] pt-4">
            <VStack className="rounded-2xl">
                <HStack className="items-center justify-between px-4 h-14">
                    <AppText
                        className="text-[14px] font-medium text-[--color-text]"
                        fontFamily="medium"
                    >
                        {t('commonall_enterfield_title_email')}
                    </AppText>
                    <AppText
                        className="text-[14px] font-normal text-[--color-text-weak]"
                        fontFamily="regular"
                        useFontForAllLanguages
                    >
                        {userInfo?.email || '--'}
                    </AppText>
                </HStack>

                <Pressable onPress={handleChangeLoginPassword}>
                    <HStack className="items-center justify-between px-4 h-14">
                        <AppText
                            className="text-[14px] font-medium text-[--color-text]"
                            fontFamily="medium"
                        >
                            {t_local.security_login_password}
                        </AppText>
                        <HStack className="items-center">
                            <AlignAndroidText className="text-[14px]  text-[--color-text-weak]">
                                {t('commonall_action_modify')}
                            </AlignAndroidText>
                            <Icon size={20} className="text-[--color-text-weak]" icon="&#xe657;" />
                        </HStack>
                    </HStack>
                </Pressable>

                <Pressable onPress={googleverificationHandler}>
                    <HStack className="items-center justify-between px-4 h-14">
                        <AppText
                            className="text-[14px] font-medium text-[--color-text]"
                            fontFamily="medium"
                        >
                            {t_local.stonks_authenticator_app}
                        </AppText>
                        <HStack className="items-center">
                            <AlignAndroidText className="text-[14px]  text-[--color-text-weak]">
                                {userInfo?.two_fa_enabled
                                    ? t('status_bound')
                                    : t_local.security_unbound}
                            </AlignAndroidText>
                            <Icon size={20} className="text-[--color-text-weak]" icon="&#xe657;" />
                        </HStack>
                    </HStack>
                </Pressable>
            </VStack>

            <Modal
                isOpen={changePwdNoticeOpen}
                onClose={() => setChangePwdNoticeOpen(false)}
                size="md"
            >
                <ModalBackdrop />
                <ModalContent>
                    <ModalBody className="px-6">
                        <AppText
                            className="text-[--color-text] text-center text-[18px] font-medium"
                            fontFamily="medium"
                        >
                            {t_local.security_change_login_pwd_notice}
                        </AppText>
                        <AppText
                            className="text-[--color-text] mt-4 text-[14px]"
                            fontFamily="regular"
                        >
                            {t_local.security_change_login_pwd_tip}
                        </AppText>
                    </ModalBody>
                    <ModalFooter className="flex-row items-center justify-center h-14 border-t border-[--color-border-line]">
                        <Button
                            className="items-center justify-center w-full h-12 rounded-lg"
                            onPress={handleConfirmChangeLoginPassword}
                        >
                            <ButtonText className="text-[--color-text]">
                                {t_local.google_i_know}
                            </ButtonText>
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </View>
    )
}
export default SafetyCenter
