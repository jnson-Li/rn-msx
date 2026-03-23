import { useCallback } from 'react'
import { Alert } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { getUserType } from '@/api/auth'
import { useRequireLogin } from '@/hooks/useRequireLogin'

export const useWalletH5Access = () => {
    const navigation = useNavigation()
    const userInfo = useSelector((state) => state.user.userInfo)
    const { requireLogin } = useRequireLogin()
    const { t } = useTranslation()

    const showBlockedAlert = useCallback(() => {
        Alert.alert(t('common_notice'), t('feature_stay_tuned'))
    }, [t])

    const checkWalletH5Access = useCallback(async () => {
        if (!userInfo?.email) {
            return false
        }

        try {
            const res = await getUserType({ email: userInfo.email })
            console.log('[ res ] >', res)
            return res?.extra?.code === 0 && res?.data?.userType === 2
        } catch (error) {
            console.log('[ checkWalletH5Access error ] >', error)
            return false
        }
    }, [userInfo?.email])

    const withWalletH5Access = useCallback(
        (onAllowed, redirectTo = { stack: 'WalletH5Page' }, onRequireAuth) => {
            return requireLogin(
                () => {
                    void (async () => {
                        const hasAccess = await checkWalletH5Access()

                        if (!hasAccess) {
                            showBlockedAlert()
                            return
                        }

                        onAllowed?.()
                    })()
                },
                redirectTo,
                onRequireAuth,
            )
        },
        [checkWalletH5Access, requireLogin, showBlockedAlert],
    )

    const navigateToWalletH5 = useCallback(() => {
        return withWalletH5Access(() => {
            navigation.navigate('BottomTabs', { screen: 'WalletH5Page' })
        })
    }, [navigation, withWalletH5Access])

    return {
        checkWalletH5Access,
        withWalletH5Access,
        navigateToWalletH5,
    }
}
