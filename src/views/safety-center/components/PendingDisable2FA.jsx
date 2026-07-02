import { useCallback, useLayoutEffect, useState } from 'react'
import { BackHandler, Keyboard, Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { StackActions, useFocusEffect, useNavigation } from '@react-navigation/native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import BackIcon from '@/assets/icon/BackIcon'
import UnbindSuccessIcon from '@/assets/icon/accont/UnbindSuccessIcon'
import { useToast } from '@/hooks/useToast.jsx'
import useRefreshUserProfile from '@/hooks/useRefreshUserProfile'
import translations from '@/views/login/components/code-info'
import { cancelDisableLost2FA } from '@/api/auth'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const getResponseCode = (response) => response?.extra?.code ?? response?.code
const getResponseMsg = (response) => response?.extra?.msg ?? response?.msg

const isUnbindAlreadyCompleted = (data) =>
    data?.two_fa_enabled === false && data?.disable_pending === false

const styles = StyleSheet.create({
    page: {
        flex: 1,
    },
    content: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'flex-start',
        paddingHorizontal: proportionalScale(40),
        paddingTop: proportionalVerticalScale(80),
    },
    iconWrapper: {
        marginBottom: proportionalVerticalScale(20),
    },
    title: {
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalVerticalScale(24),
        textAlign: 'center',
        marginBottom: proportionalVerticalScale(12),
    },
    description: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(20),
        textAlign: 'center',
    },
    footer: {
        paddingHorizontal: proportionalScale(16),
    },
    cancelButton: {
        height: proportionalVerticalScale(44),
        borderRadius: proportionalScale(12),
    },
    cancelButtonText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(22),
    },
    backButton: {
        paddingTop: 5,
        paddingRight: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
})

const PendingDisable2FA = () => {
    const { t, i18n } = useTranslation()
    const navigation = useNavigation()
    const insets = useSafeAreaInsets()
    const toast = useToast()
    const refreshUserProfile = useRefreshUserProfile()
    const [cancelLoading, setCancelLoading] = useState(false)
    const currentLang = i18n.language || 'en'
    const t_local = translations[currentLang] || translations.en

    const goBackToUserCenter = useCallback(() => {
        const state = navigation.getState()
        const routes = state?.routes ?? []
        const userCenterIndex = routes.findIndex((route) => route.name === 'UserCenter')

        if (userCenterIndex >= 0) {
            navigation.dispatch(StackActions.pop(routes.length - 1 - userCenterIndex))
            return
        }

        navigation.replace('UserCenter')
    }, [navigation])

    const handleCancelUnbind = async () => {
        if (cancelLoading) return
        try {
            setCancelLoading(true)
            const response = await cancelDisableLost2FA()

            if (isUnbindAlreadyCompleted(response?.data)) {
                await refreshUserProfile()
                toast.show({
                    message: t_local.stonks_authenticator_app_unbind_completed_cancel_failed,
                    type: 'error',
                })
                goBackToUserCenter()
                return
            }

            if (getResponseCode(response) === 0) {
                await refreshUserProfile()
                toast.show({
                    message: t_local.stonks_authenticator_app_cancel_unbind_success,
                    type: 'success',
                })
                goBackToUserCenter()
            } else {
                toast.show({
                    message: getResponseMsg(response) || t('change_email_error_send_failed'),
                    type: 'error',
                })
            }
        } catch (error) {
            console.error('撤销解绑失败:', error)
            toast.show({
                message: t('change_email_error_send_failed'),
                type: 'error',
            })
        } finally {
            setCancelLoading(false)
        }
    }

    useLayoutEffect(() => {
        navigation.setOptions({
            title: t_local.security_verification,
            headerLeft: () => (
                <Pressable onPress={goBackToUserCenter} style={styles.backButton}>
                    <BackIcon />
                </Pressable>
            ),
        })
    }, [navigation, t_local, goBackToUserCenter])

    useFocusEffect(
        useCallback(() => {
            Keyboard.dismiss()
            refreshUserProfile()

            const onBackPress = () => {
                goBackToUserCenter()
                return true
            }

            const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress)
            return () => subscription.remove()
        }, [goBackToUserCenter, refreshUserProfile]),
    )

    return (
        <View className="flex-1 bg-[--bg-color]" style={styles.page}>
            <View style={styles.content}>
                <View style={styles.iconWrapper}>
                    <UnbindSuccessIcon width={80} height={80} />
                </View>
                <AppText
                    className="text-[--color-text]"
                    style={styles.title}
                    fontFamily="medium"
                >
                    {t_local.stonks_authenticator_app_unbind_pending_title}
                </AppText>
                <AppText
                    className="text-[--color-text-subtle]"
                    style={styles.description}
                    fontFamily="regular"
                >
                    {t_local.stonks_authenticator_app_unbind_pending_tip}
                </AppText>
            </View>

            <View style={[styles.footer, { paddingBottom: insets.bottom + proportionalVerticalScale(16) }]}>
                <AppButton
                    type="green"
                    style={styles.cancelButton}
                    textStyle={styles.cancelButtonText}
                    loading={cancelLoading}
                    onPress={handleCancelUnbind}
                >
                    {t_local.stonks_authenticator_app_cancel_unbind}
                </AppButton>
            </View>
        </View>
    )
}

export default PendingDisable2FA
