import React from 'react'
import { View, Pressable, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import { Modal, ModalBackdrop, ModalContent, ModalBody, ModalFooter } from '@/components/ui/modal'
import { ConfirmOutcome } from './confirmOutcome'
import {
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const styles = StyleSheet.create({
    title: {
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalVerticalScale(25),
    },
    body: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(20),
        marginTop: proportionalVerticalScale(16),
    },
    footerBtn: {
        flex: 1,
        height: proportionalVerticalScale(50),
        alignItems: 'center',
        justifyContent: 'center',
    },
    footerText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(22),
    },
})

const UnableSelfServeModal = ({ isOpen, outcome, onClose, onContactSupport }) => {
    const { t } = useTranslation()

    const bodyKey =
        outcome === ConfirmOutcome.DISTRIBUTOR
            ? 'unable_login_self_serve_distributor'
            : 'unable_login_self_serve_no_factors'

    return (
        <Modal isOpen={isOpen} onClose={onClose} size="md">
            <ModalBackdrop />
            <ModalContent>
                <ModalBody className="px-4 py-8">
                    <AppText
                        className="text-center text-[--color-text]"
                        style={styles.title}
                        fontFamily="medium"
                    >
                        {t('unable_login_self_serve_title')}
                    </AppText>
                    <AppText
                        className="text-center text-[--color-text-weak]"
                        style={styles.body}
                        fontFamily="regular"
                    >
                        {t(bodyKey)}
                    </AppText>
                </ModalBody>
                <ModalFooter className="flex-row items-center border-t border-[--color-border-line] p-0">
                    <Pressable style={styles.footerBtn} onPress={onClose}>
                        <AppText
                            className="text-[--color-text-weak]"
                            style={styles.footerText}
                            fontFamily="regular"
                        >
                            {t('unable_login_cancel')}
                        </AppText>
                    </Pressable>
                    <View className="w-px h-full bg-[--color-border-line]" />
                    <Pressable style={styles.footerBtn} onPress={onContactSupport}>
                        <AppText
                            className="text-[--color-text-green-deep]"
                            style={styles.footerText}
                            fontFamily="medium"
                        >
                            {t('unable_login_contact_support')}
                        </AppText>
                    </Pressable>
                </ModalFooter>
            </ModalContent>
        </Modal>
    )
}

export default UnableSelfServeModal
