import React from 'react'
import { View, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import ModalAlertRaw from '@/components/ModalAlert'
import { scale } from '@/utils/size-matters'
import { WarningTriangleIcon } from '@/assets/icon'

const ModalAlert: React.ComponentType<any> = ModalAlertRaw

type PassKeyLoginFailedModalProps = {
    visible: boolean
    onClose: () => void
}

export default function PassKeyLoginFailedModal({
    visible,
    onClose,
}: PassKeyLoginFailedModalProps) {
    const { t } = useTranslation()

    return (
        <ModalAlert visible={visible} onClose={onClose} closeOnBackdrop={false}>
            <View style={styles.content}>
                <View style={styles.iconContent}>
                    <WarningTriangleIcon size={scale(28)} />
                </View>
                <AppText
                    className="text-[--color-text] text-center"
                    style={styles.title}
                    fontFamily='semibold'
                >
                    {t('passkey_login_failed_title')}
                </AppText>
                <AppText
                    className="text-[--color-text-subtle] text-center leading-normal"
                    style={styles.desc}
                >
                    {t('passkey_login_failed_desc')}
                </AppText>
                <AppButton
                    type="gray"
                    className="rounded-full w-full"
                    style={styles.confirmButton}
                    textClassName="font-semibold"
                    textStyle={styles.confirmButtonText}
                    onPress={onClose}
                >
                    {t('passkey_unsupported_confirm')}
                </AppButton>
            </View>
        </ModalAlert>
    )
}

const styles = StyleSheet.create({
    content: {
        alignItems: 'center',
        padding: scale(24),
    },
    title: {
        fontSize: scale(24),
        marginTop: scale(24),
    },
    desc: {
        fontSize: scale(14),
        marginTop: scale(16),
    },
    confirmButton: {
        height: scale(44),
        marginTop: scale(24),
    },
    confirmButtonText: {
        fontSize: scale(16),
    },
    iconContent: {
        width: scale(56),
        height: scale(56),
        borderRadius: scale(14),
        borderWidth: scale(1),
        borderStyle: 'solid',
        borderColor: '#F0B10033',
        backgroundColor: '#F0B1000D',
        alignItems: 'center',
        justifyContent: 'center',
    },
});
