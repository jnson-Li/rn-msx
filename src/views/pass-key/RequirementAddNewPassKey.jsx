import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import { scale } from '@/utils/size-matters'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'

export default function RequirementAddNewPassKey() {
    const insets = useSafeAreaInsets()
    const navigation = useNavigation()
    const { t } = useTranslation()

    return (
        <View className="flex-1" style={{ paddingBottom: insets.bottom }}>
            <View className="flex-1" style={styles.page}>
                <AppText
                    className="leading-normal text-[--color-text]"
                    style={styles.title}
                    fontFamily="medium"
                >
                    {t('passkey_add_new_title')}
                </AppText>
                <View style={styles.requirementItem}>
                    <AppText className="text-[--color-text]" style={styles.requirementTitle}>
                        {t('passkey_requirement_step1_title')}
                    </AppText>
                    <AppText
                        className="text-[--color-text-weak]"
                        style={styles.requirementDescription}
                    >
                        {t('passkey_requirement_step1_desc')}
                    </AppText>
                </View>
                <View style={styles.requirementItem}>
                    <AppText className="text-[--color-text]" style={styles.requirementTitle}>
                        {t('passkey_requirement_step2_title')}
                    </AppText>
                    <AppText
                        className="text-[--color-text-weak]"
                        style={styles.requirementDescription}
                    >
                        {t('passkey_requirement_step2_desc')}
                    </AppText>
                </View>
            </View>
            <View style={styles.submitContent}>
                <AppButton
                    type="green"
                    className="rounded-full"
                    style={styles.submitButton}
                    textClassName="font-medium"
                    textStyle={styles.submitButtonText}
                    onPress={() => navigation.replace('AddNewPassKey')}
                >
                    {t('passkey_add_new_start_verify')}
                </AppButton>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    page: {
        paddingHorizontal: scale(20),
    },
    title: {
        fontSize: scale(28),
        marginVertical: scale(16),
    },
    requirementItem: {
        paddingVertical: scale(16),
    },
    requirementTitle: {
        fontSize: scale(16),
        lineHeight: scale(22.4),
    },
    requirementDescription: {
        fontSize: scale(14),
        lineHeight: scale(22.4),
        marginTop: scale(6),
    },
    submitContent: {
        paddingHorizontal: scale(16),
        paddingVertical: scale(10),
    },
    submitButton: {
        height: scale(44),
    },
    submitButtonText: {
        fontSize: scale(16),
    },
})
