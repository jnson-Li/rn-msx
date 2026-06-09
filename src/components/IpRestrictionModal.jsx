/**
 * IP 限制提示弹窗
 */
import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import { Button, ButtonText } from '@/components/ui/button'
import { Modal, ModalBackdrop, ModalContent, ModalBody, ModalFooter } from '@/components/ui/modal'

import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const styles = StyleSheet.create({
    modalTitle: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(17),
    },
    modalParagraph: {
        marginTop: proportionalVerticalScale(16),
        fontSize: proportionalFontScale(14),
        textAlign: 'left',
    },
    modalButton: {
        height: proportionalVerticalScale(48),
        paddingHorizontal: proportionalScale(16),
    },
    modalButtonText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(17),
    },
    modalContent: {
        width: proportionalScale(320),
    },
})

export function IpRestrictionContent({ onClose, ip, showConfirmButton = true }) {
    const { t } = useTranslation()

    return (
        <ModalContent style={styles.modalContent}>
            <ModalBody className="px-[24px] pb-2">
                <View>
                    <Text
                        className="text-[--color-text] text-center text-[16px] font-[500]"
                        style={styles.modalTitle}
                    >
                        {t('ip_restriction_title')}
                    </Text>
                    <Text
                        className="text-[--color-text] mt-4 leading-normal font-[400]"
                        style={styles.modalParagraph}
                    >
                        {ip
                            ? t('ip_restriction_body_with_ip', { ip })
                            : t('ip_restriction_body_no_ip')}
                    </Text>
                </View>
            </ModalBody>
            {showConfirmButton ? (
                <ModalFooter className="flex-row items-center justify-center  border-t border-[--color-border-line]">
                    <Button
                        className="w-full h-12  bg-[transparent] items-center justify-center"
                        style={styles.modalButton}
                        onPress={onClose}
                    >
                        <ButtonText
                            className="text-[--color-text] font-[500]"
                            style={styles.modalButtonText}
                        >
                            {t('ip_restriction_confirm')}
                        </ButtonText>
                    </Button>
                </ModalFooter>
            ) : null}
        </ModalContent>
    )
}

export default function IpRestrictionModal({ isOpen, onClose, ip }) {
    return (
        <Modal isOpen={isOpen} onClose={onClose}>
            <ModalBackdrop />
            <IpRestrictionContent onClose={onClose} ip={ip} />
        </Modal>
    )
}
