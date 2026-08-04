import React from 'react'
import { Pressable, View, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import ModalAlertRaw from '@/components/ModalAlert'
import { proportStyles } from '@/styles/proportStyles'
import { ps, scale } from '@/utils/size-matters'

const ModalAlert: React.ComponentType<any> = ModalAlertRaw

type RemovePassKeyConfirmModalProps = {
    visible: boolean
    onClose: () => void
    onConfirm: () => void
}

export default function RemovePassKeyConfirmModal({
    visible,
    onClose,
    onConfirm,
}: RemovePassKeyConfirmModalProps) {
    const { t } = useTranslation()

    return (
        <ModalAlert visible={visible} onClose={onClose} closeOnBackdrop={false}>
            <View className="items-center" style={styles.modalContent}>
                <AppText fontFamily="medium" className="text-[--color-text]" style={styles.title}>
                    {t('passkey_remove_confirm_title')}
                </AppText>
                <AppText className="text-[--color-text] leading-normal" style={styles.description}>
                    {t('passkey_remove_confirm_content')}
                </AppText>
            </View>

            <View
                className="flex-row border-[--color-border-line] border-t"
                style={styles.actionContent}
            >
                <Pressable className="flex-1 items-center justify-center" onPress={onClose}>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text]"
                        style={styles.actionButton}
                    >
                        {t('colisting_general_btn_cancel')}
                    </AppText>
                </Pressable>
                <View className="bg-[--color-background-primary100]" style={proportStyles.w1} />
                <Pressable className="flex-1 items-center justify-center" onPress={onConfirm}>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-down]"
                        style={styles.actionButton}
                    >
                        {t('passkey_remove_confirm_continue')}
                    </AppText>
                </Pressable>
            </View>
        </ModalAlert>
    )
}

const styles = StyleSheet.create({
    title: {
        fontSize: scale(18),
    },
    description: {
        marginTop: scale(24),
        fontSize: scale(14),
    },
    modalContent: {
        paddingTop: scale(32),
        paddingBottom: scale(24),
        paddingHorizontal: scale(29),
    },
    actionContent: {
        height: scale(50),
    },
    actionButton: {
        fontSize: scale(16),
    },
})
