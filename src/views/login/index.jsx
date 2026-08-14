import { useState } from 'react'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'

import { Button, ButtonText } from '@/components/ui/button'
import { HStack } from '@/components/ui'
import { Modal, ModalBackdrop, ModalContent, ModalBody, ModalFooter } from '@/components/ui/modal'
import { useSelector } from 'react-redux'
import AppText from '@/components/AppText'
import {
    View,
    TouchableOpacity,
    Platform,
    ScrollView,
    KeyboardAvoidingView,
    StyleSheet,
} from 'react-native'
import { useTranslation } from 'react-i18next'
import AsyncStorage from '@react-native-async-storage/async-storage'

import 'react-native-get-random-values'
import { persistor } from '@/store'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'
const env = process.env.EXPO_PUBLIC_APP_VARIANT
import TermService from './components/TermService'
import PrivacyProtection from './components/PrivacyProtection'
import LoginComponents from './components/LoginComponents'
import RegisterComponents from './components/RegisterComponents'

const styles = StyleSheet.create({
    safeArea: {
        paddingHorizontal: proportionalScale(16),
        paddingTop: proportionalVerticalScale(16),
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: proportionalVerticalScale(120),
    },
    debugButton: {
        padding: proportionalScale(16),
        marginTop: proportionalVerticalScale(48),
    },
    debugText: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalVerticalScale(18),
    },
    footer: {
        position: 'absolute',
        left: proportionalScale(16),
        right: proportionalScale(16),
    },
    footerText: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalVerticalScale(18),
    },
    modalTitle: {
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalVerticalScale(24),
    },
    modalParagraph: {
        marginTop: proportionalVerticalScale(16),
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(22),
    },
    modalButton: {
        height: proportionalVerticalScale(48),
        borderRadius: proportionalScale(8),
        paddingHorizontal: proportionalScale(16),
    },
    modalButtonText: {
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalVerticalScale(24),
    },
})

const Login = ({ route }) => {
    const [MACCodeModal, setMACCodeModal] = useState(false)
    const { loginOrRegister } = useSelector((state) => state.user)
    const insets = useSafeAreaInsets()

    const { t } = useTranslation()
    const redirectTo = route?.params?.stack || null
    const accountFlow = route?.params?.accountFlow || null
    const initialEmail = route?.params?.email || ''
    const [confirmSendModule, setConfirmSendModule] = useState(false)
    const [PrivacyProtectionModule, setPrivacyProtectionModule] = useState(false)

    const confirmSendModuleClose = () => {
        setConfirmSendModule(false)
    }
    const PrivacyProtectionClose = () => {
        setPrivacyProtectionModule(false)
    }

    const handleClearAllLocalData = async () => {
        await persistor.flush()
        await persistor.purge()
        await AsyncStorage.clear()
    }

    return (
        <SafeAreaView
            edges={['top', 'bottom']}
            className="flex-1 bg-[--bg-color]"
            style={styles.safeArea}
        >
            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={styles.scrollContent}
                >
                    {loginOrRegister === 'login' ? (
                        <LoginComponents
                            redirectTo={redirectTo}
                            accountFlow={accountFlow}
                            initialEmail={initialEmail}
                            setMACCodeModal={setMACCodeModal}
                        />
                    ) : (
                        <RegisterComponents
                            accountFlow={accountFlow}
                            setMACCodeModal={setMACCodeModal}
                        />
                    )}

                    {env == 'development' && (
                        <TouchableOpacity
                            className="p-4 mt-12 border border-[--color-text-error]"
                            style={styles.debugButton}
                            onPress={handleClearAllLocalData}
                        >
                            <AppText
                                className="text-[--color-text] text-center text-[12px]"
                                style={styles.debugText}
                            >
                                测试环境清除缓存
                            </AppText>
                        </TouchableOpacity>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>
            <HStack
                className="flex-wrap items-center justify-center w-full"
                style={[styles.footer, { bottom: proportionalVerticalScale(20) + insets.bottom }]}
            >
                <AppText
                    className="text-[--color-text-weak] text-[12px]"
                    style={styles.footerText}
                    fontFamily="regular"
                >
                    {loginOrRegister === 'login'
                        ? t('login_agree_terms_login')
                        : t('login_foot_tip1')}
                </AppText>
                <TouchableOpacity onPress={() => setConfirmSendModule(true)}>
                    <AppText
                        className="text-[--color-text] text-[12px]"
                        style={styles.footerText}
                        fontFamily="regular"
                    >
                        {t('login_foot_tip2')}
                    </AppText>
                </TouchableOpacity>
                <AppText
                    className="text-[--color-text-weak] text-[12px]"
                    style={styles.footerText}
                    fontFamily="regular"
                >
                    {t('login_foot_tip3')}
                </AppText>
                <TouchableOpacity onPress={() => setPrivacyProtectionModule(true)}>
                    <AppText
                        className="text-[--color-text] text-[12px]"
                        style={styles.footerText}
                        fontFamily="regular"
                    >
                        {t('login_foot_tip4')}
                    </AppText>
                </TouchableOpacity>
            </HStack>

            <Modal
                isOpen={MACCodeModal}
                onClose={() => {
                    setMACCodeModal(false)
                }}
                size="md"
            >
                <ModalBackdrop />
                <ModalContent>
                    <ModalBody className="px-6">
                        <AppText
                            className="text-[--color-text] text-center text-[18px] font-medium "
                            style={styles.modalTitle}
                            fontFamily="medium"
                        >
                            {t('login_not_code_title')}
                        </AppText>
                        <AppText
                            className="text-[--color-text] mt-4"
                            style={styles.modalParagraph}
                            fontFamily="regular"
                        >
                            {' '}
                            {t('login_not_code_title2')}
                        </AppText>
                        <AppText
                            className="text-[--color-text] mt-4"
                            style={styles.modalParagraph}
                            fontFamily="regular"
                        >
                            {t('login_not_code_tip1')}
                        </AppText>
                        <AppText
                            className="text-[--color-text] mt-4"
                            style={styles.modalParagraph}
                            fontFamily="regular"
                        >
                            {t('login_not_code_tip2')}
                        </AppText>
                        <AppText
                            className="text-[--color-text] mt-4"
                            style={styles.modalParagraph}
                            fontFamily="regular"
                        >
                            {t('login_not_code_tip3')}
                        </AppText>
                        <AppText
                            className="text-[--color-text] mt-4"
                            style={styles.modalParagraph}
                            fontFamily="regular"
                        >
                            {t('login_not_code_tip4')}
                        </AppText>
                    </ModalBody>
                    <ModalFooter className="flex-row items-center justify-center h-14 border-t border-[--color-border-line]">
                        <Button
                            className="items-center justify-center w-full h-12 rounded-lg"
                            style={styles.modalButton}
                            onPress={() => {
                                setMACCodeModal(false)
                            }}
                        >
                            <ButtonText
                                className="text-[--color-text]"
                                style={styles.modalButtonText}
                            >
                                {t('ok_component_okline_common_confirm')}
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
