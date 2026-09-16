import React from 'react'
import { View, Pressable, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import Icon from '@/components/Icon'
import LoginBack from '@/assets/icon/LoginBack'
import { HStack } from '@/components/ui'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        paddingHorizontal: proportionalScale(20),
        paddingTop: proportionalVerticalScale(16),
    },
    title: {
        fontSize: proportionalFontScale(22),
        lineHeight: proportionalVerticalScale(32),
        marginTop: proportionalVerticalScale(24),
    },
    subtitle: {
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalVerticalScale(17),
        marginTop: proportionalVerticalScale(4),
    },
    optionCard: {
        borderRadius: proportionalScale(12),
        paddingHorizontal: proportionalScale(16),
        paddingVertical: proportionalVerticalScale(20),
        marginTop: proportionalVerticalScale(12),
        minHeight: proportionalVerticalScale(85),
        justifyContent: 'center',
    },
    optionTitle: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(22),
    },
    optionDesc: {
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalVerticalScale(17),
        marginTop: proportionalVerticalScale(4),
    },
})

const OptionCard = ({ title, description, onPress }) => (
    <Pressable
        onPress={onPress}
        className="flex-row items-center justify-between border border-[--color-border-line] bg-[--color-background-primary50]"
        style={styles.optionCard}
    >
        <View className="flex-1 pr-3">
            <AppText className="text-[--color-text]" style={styles.optionTitle} fontFamily="medium">
                {title}
            </AppText>
            <AppText
                className="text-[--color-text-weak]"
                style={styles.optionDesc}
                fontFamily="regular"
            >
                {description}
            </AppText>
        </View>
        <Icon size={proportionalScale(14)} className="text-[--color-icon-subtle]" icon="&#xe69c;" />
    </Pressable>
)

const UnableToLogin = () => {
    const navigation = useNavigation()
    const route = useRoute()
    const { t } = useTranslation()
    const email = (route?.params?.email || '').replace(/\s+/g, '')

    const goBack = () => {
        if (navigation.canGoBack()) {
            navigation.goBack()
            return
        }
        navigation.reset({
            index: 0,
            routes: [{ name: 'Login' }],
        })
    }

    const emailParams = email ? { email } : undefined

    return (
        <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-[--bg-color]">
            <View style={styles.safeArea}>
                <HStack className="items-center w-full">
                    <Pressable onPress={goBack}>
                        <LoginBack size={proportionalScale(26)} />
                    </Pressable>
                </HStack>

                <AppText className="text-[--color-text]" style={styles.title} fontFamily="medium">
                    {t('unable_login_title')}
                </AppText>
                <AppText
                    className="text-[--color-text-weak]"
                    style={styles.subtitle}
                    fontFamily="regular"
                >
                    {t('unable_login_subtitle')}
                </AppText>

                <View className="mt-8">
                    <OptionCard
                        title={t('unable_login_forgot_password_title')}
                        description={t('unable_login_forgot_password_desc')}
                        onPress={() => navigation.push('ForgotPasswordVerify', emailParams)}
                    />
                    <OptionCard
                        title={t('unable_login_email_unavailable_title')}
                        description={t('unable_login_email_unavailable_desc')}
                        onPress={() => navigation.push('EmailUnavailableConfirm', emailParams)}
                    />
                </View>
            </View>
        </SafeAreaView>
    )
}

export default UnableToLogin
