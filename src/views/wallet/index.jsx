import { useCallback, useEffect, useState } from 'react'
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native'
import { useSelector } from 'react-redux'
import WalletH5Page from './components/WalletH5Page'
import { ComingSoonIcon } from '@/assets/icon'
import NetworkError from '@/assets/icon/NetworkError'
import { getUserType } from '@/api/auth'
import { useTranslation } from 'react-i18next'
import { proportStyles } from '@/styles/proportStyles'
import { useIsFocused } from '@react-navigation/core'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import { webviewControl } from '@/views/webview/WebViewProvider'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

export default function Wallet() {
    const userInfo = useSelector((state) => state.user.userInfo)
    const [userType, setUserType] = useState(null)
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState(false)
    const isFocused = useIsFocused()
    const { t } = useTranslation()

    const fetchUserType = useCallback(() => {
        if (!userInfo?.email) {
            setLoadError(true)
            setLoading(false)
            return
        }

        setLoading(true)
        getUserType({ email: userInfo.email })
            .then((res) => {
                const nextUserType = res?.data?.userType
                if (nextUserType == null) {
                    throw new Error('check-user-type response missing userType')
                }
                setUserType(nextUserType)
                setLoadError(false)
            })
            .catch((err) => {
                console.log('获取用户来源失败', err)
                setLoadError(true)
            })
            .finally(() => {
                setLoading(false)
            })
    }, [userInfo?.email])

    useEffect(() => {
        if (!isFocused) return
        fetchUserType()
    }, [isFocused, fetchUserType])

    useEffect(() => {
        if (!isFocused || (!loadError && userType != null)) return

        // 共享 WebView 是全局绝对定位层。原生准入接口失败或尚未完成时主动隐藏，
        // 避免旧 XCard WebView 继续覆盖在原生 loading/失败重试页上形成黑屏。
        webviewControl.hide()
    }, [isFocused, loadError, userType])

    // 本次请求失败时优先显示重试页，不能继续使用上一次成功留下的 userType。
    if (loadError || userType == null) {
        return (
            <View className="flex-1 px-[20px]">
                <View className="flex-1 flex-col items-center justify-center">
                    {loading ? (
                        <ActivityIndicator size="large" color="#999" />
                    ) : (
                        <>
                            <NetworkError size={proportionalScale(112)} />
                            <AppText
                                style={styles.errorTitle}
                                className="text-center text-[--color-text]"
                                fontFamily="regular"
                            >
                                {t('market_list_error_title')}
                            </AppText>
                            <AppText
                                style={styles.errorDesc}
                                className="text-center text-[--color-text-subtle]"
                                fontFamily="regular"
                            >
                                {t('market_list_error_network_retry')}
                            </AppText>
                            <AppButton
                                type="gray"
                                onPress={fetchUserType}
                                className="rounded-full"
                                style={styles.reloadButton}
                                textStyle={styles.reloadButtonText}
                            >
                                {t('commonall_btn_reload')}
                            </AppButton>
                        </>
                    )}
                </View>
            </View>
        )
    }

    if (userType === 2) {
        return <WalletH5Page />
    }

    return (
        <View className="flex-1 px-[20px]">
            <View className="flex-1 flex-col items-center justify-center">
                <ComingSoonIcon />
                <Text
                    style={{ width: '70%', ...proportStyles.fontSize14, ...proportStyles.mt23 }}
                    className="text-center font-[400] text-[--color-text-subtle]"
                >
                    {t('stonks_service_not_activated')}
                </Text>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    errorTitle: {
        marginTop: proportionalScale(4),
        fontSize: proportionalFontScale(17),
        lineHeight: proportionalFontScale(24),
    },
    errorDesc: {
        marginTop: proportionalScale(8),
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalFontScale(19),
    },
    reloadButton: {
        height: proportionalVerticalScale(40),
        paddingHorizontal: proportionalScale(32),
        marginTop: proportionalScale(20),
        minWidth: proportionalScale(140),
    },
    reloadButtonText: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
    },
})
