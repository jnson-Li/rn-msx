import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import { scale } from '@/utils/size-matters'
import { SecurityStarIcon } from '@/assets/icon'
import { useLocalAuth } from '@/hooks/useLocalAuth'
import SecurityUserDarkIcon from '@/assets/icon/pass-key/SecurityUserDarkIcon.png'
import SecurityUserLightIcon from '@/assets/icon/pass-key/SecurityUserLightIcon.png'
import { Image } from 'expo-image'
import { useSelector } from 'react-redux'

const styles = StyleSheet.create({
    titleContent: {
        paddingHorizontal: scale(20),
        paddingVertical: scale(16),
    },
    pageTitle: {
        fontSize: scale(28),
    },
    pageDescription: {
        fontSize: scale(12),
        marginTop: scale(8),
    },
    confirmButtonContent: {
        paddingHorizontal: scale(16),
        paddingVertical: scale(10),
    },
    confirmButton: {
        height: scale(44),
    },
    confirmButtonText: {
        fontSize: scale(16),
        fontWeight: '500',
    },
    unableButton: {
        height: scale(44),
        marginTop: scale(16),
    },
    unableButtonText: {
        fontSize: scale(16),
        fontWeight: '500',
    },
    securityUserIcon: {
        width: scale(100),
        height: scale(119),
    },
    starIcon: {
        width: scale(48),
        top: scale(5),
        right: scale(-26),
    },
    icon: {
        marginTop: 'auto',
        marginBottom: scale(190),
    },
})

export default function AddNewPassKey() {
    const insets = useSafeAreaInsets()
    const navigation = useNavigation()
    const { t } = useTranslation()
    const { authentication } = useLocalAuth()
    const theme = useSelector((state) => state.user.theme)

    const handleStartVerify = async () => {
        try {
            await authentication()
            navigation.replace('VerifyAddNewPassKey')
        } catch {
            // 用户取消或验证失败，停留在当前页（useLocalAuth 已处理 lockout/未录入提示）
        }
    }

    return (
        <View className="flex-1" style={{ paddingBottom: insets.bottom }}>
            <View style={styles.titleContent}>
                <AppText
                    className="text-[--color-text] leading-normal"
                    style={styles.pageTitle}
                    fontFamily="medium"
                >
                    {t('passkey_add_new_verify_title')}
                </AppText>
                <AppText
                    className="text-[--color-text-weak] leading-normal"
                    style={styles.pageDescription}
                >
                    {t('passkey_add_new_subtitle')}
                </AppText>
            </View>
            <View className="flex-1 items-center">
                <View className="relative" style={styles.icon}>
                    <Image
                        source={theme === 'dark' ? SecurityUserDarkIcon : SecurityUserLightIcon}
                        style={styles.securityUserIcon}
                    />
                    <View className="absolute" style={styles.starIcon}>
                        <SecurityStarIcon />
                    </View>
                </View>
            </View>
            <View className="mt-auto" style={styles.confirmButtonContent}>
                <AppButton
                    type="green"
                    className="rounded-full"
                    style={styles.confirmButton}
                    textStyle={styles.confirmButtonText}
                    onPress={handleStartVerify}
                >
                    {t('passkey_add_new_start_verify')}
                </AppButton>
                <AppButton
                    type="contrast"
                    className="rounded-full bg-transparent"
                    style={styles.unableButton}
                    textStyle={styles.unableButtonText}
                    textClassName="text-[--color-text]"
                >
                    {t('passkey_add_new_unable_verify')}
                </AppButton>
            </View>
        </View>
    )
}
