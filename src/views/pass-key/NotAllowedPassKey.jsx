import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/core'
import { AndroidIcon, AppleIcon } from '@/assets/icon'
import AppText from '@/components/AppText'
import { Platform, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppButton from '@/components/AppButton'
import { scale } from '@/utils/size-matters'

const styles = StyleSheet.create({
    confirmButtonContent: {
        paddingHorizontal: scale(16),
        paddingVertical: scale(10),
    },
    confirmButton: {
        height: scale(44),
    },
    confirmButtonText: {
        fontSize: scale(16),
    },
    title: {
        fontSize: scale(24),
        marginVertical: scale(24),
    },
    description: {
        fontSize: scale(14),
        marginHorizontal: scale(24),
    },
    icon: {
        marginTop: scale(24),
        width: scale(86),
        height: scale(86),
    },
})

export default function NotAllowedPassKey() {
    const { t } = useTranslation()
    const insets = useSafeAreaInsets()
    const navigation = useNavigation()

    const isIOS = Platform.OS === 'ios'

    return (
        <View className="flex-1" style={{ paddingBottom: insets.bottom }}>
            <View className="items-center">
                <View style={styles.icon}>{isIOS ? <AppleIcon /> : <AndroidIcon />}</View>
                <AppText
                    className="leading-normal text-[--color-text] text-center"
                    style={styles.title}
                    fontFamily="medium"
                >
                    {t('passkey_not_allowed_title')}
                </AppText>
                <AppText
                    className="leading-normal text-[--color-text-subtle] text-center"
                    style={styles.description}
                >
                    {t(isIOS ? 'passkey_not_allowed_ios_desc' : 'passkey_not_allowed_android_desc')}
                </AppText>
            </View>
            <View className="mt-auto" style={styles.confirmButtonContent}>
                <AppButton
                    type="gray"
                    className="rounded-full"
                    style={styles.confirmButton}
                    textClassName="font-medium"
                    textStyle={styles.confirmButtonText}
                    onPress={() => navigation.goBack()}
                >
                    {t('passkey_learn_more_button')}
                </AppButton>
            </View>
        </View>
    )
}
