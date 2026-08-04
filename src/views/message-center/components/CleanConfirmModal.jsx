import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import AppText from '@/components/AppText'
import ModalAlert from '@/components/ModalAlert'
import { jsTheme } from '@/theme/jstheme'
import { proportStyles } from '@/styles/proportStyles'
import { scale } from '@/utils/size-matters'

export default function CleanConfirmModal({ visible, loading, onClose, onConfirm }) {
    const { t } = useTranslation()
    const { theme } = useSelector((state) => state.user)

    // 请求进行中禁止关闭/重复提交
    const handleClose = () => {
        if (loading) return
        onClose?.()
    }

    return (
        <ModalAlert visible={visible} onClose={handleClose}>
            <View className="items-center" style={styles.modalContent}>
                <AppText fontFamily="medium" className="text-[--color-text]" style={styles.title}>
                    {t('msg_center_clean_confirm_title')}
                </AppText>
                <AppText className="text-[--color-text] leading-normal" style={styles.description}>
                    {t('msg_center_clean_confirm_content')}
                </AppText>
            </View>

            <View
                className="flex-row border-[--color-border-line] border-t"
                style={styles.actionContent}
            >
                <Pressable
                    className="flex-1 items-center justify-center"
                    onPress={handleClose}
                    disabled={loading}
                >
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text]"
                        style={styles.actionButton}
                    >
                        {t('colisting_general_btn_cancel')}
                    </AppText>
                </Pressable>
                <View className="bg-[--color-background-primary100]" style={proportStyles.w1} />
                <Pressable
                    className="flex-1 items-center justify-center"
                    onPress={onConfirm}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator size="small" color={jsTheme[theme].colorTextWeak} />
                    ) : (
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-down]"
                            style={styles.actionButton}
                        >
                            {t('msg_center_clean_confirm_btn')}
                        </AppText>
                    )}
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
        paddingHorizontal: scale(24),
    },
    actionContent: {
        height: scale(50),
    },
    actionButton: {
        fontSize: scale(16),
    },
})
