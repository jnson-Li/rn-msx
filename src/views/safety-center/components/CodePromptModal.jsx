import { StyleSheet, Text } from 'react-native'
import { useTranslation } from 'react-i18next'

import { Button, ButtonText } from '@/components/ui/button'
import { Modal, ModalBackdrop, ModalContent, ModalBody, ModalFooter } from '@/components/ui/modal'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const styles = StyleSheet.create({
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
        height: proportionalVerticalScale(44),
        borderRadius: proportionalScale(8),
        paddingHorizontal: proportionalScale(16),
    },
    modalButtonText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(24),
    },
})

const CodePromptModal = ({ isOpen, onClose }) => {
    const { t } = useTranslation()

    return (
        <Modal isOpen={isOpen} onClose={onClose}>
            <ModalBackdrop />
            <ModalContent>
                <ModalBody className="px-6">
                    <Text
                        className="text-[--color-text] text-center text-[18px] font-medium"
                        style={styles.modalTitle}
                    >
                        {t('login_not_code_title')}
                    </Text>
                    <Text className="text-[--color-text] mt-4" style={styles.modalParagraph}>
                        {' '}
                        {t('login_not_code_title2')}
                    </Text>
                    <Text className="text-[--color-text] mt-4" style={styles.modalParagraph}>
                        {t('login_not_code_tip1')}
                    </Text>
                    <Text className="text-[--color-text] mt-4" style={styles.modalParagraph}>
                        {t('login_not_code_tip2')}
                    </Text>
                    <Text className="text-[--color-text] mt-4" style={styles.modalParagraph}>
                        {t('login_not_code_tip3')}
                    </Text>
                    <Text className="text-[--color-text] mt-4" style={styles.modalParagraph}>
                        {t('login_not_code_tip4')}
                    </Text>
                </ModalBody>
                <ModalFooter className="flex-row items-center justify-center h-14 border-t border-[--color-border-line]">
                    <Button
                        className="items-center justify-center w-full h-12 rounded-lg"
                        style={styles.modalButton}
                        onPress={onClose}
                    >
                        <ButtonText className="text-[--color-text]" style={styles.modalButtonText}>
                            {t('login_not_code_affirm')}
                        </ButtonText>
                    </Button>
                </ModalFooter>
            </ModalContent>
        </Modal>
    )
}

export default CodePromptModal
