import { useCallback, useEffect, useRef, useState } from 'react'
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
    // 用于区分“首次加载失败”和“已经成功显示过后的刷新失败”。
    // 一旦 XCard 成功显示过，后续切回钱包时 check-user-type 的临时失败不应
    // 立即销毁当前 WebView，否则用户会看到黑屏或失败页，而不是之前可用的 XCard。
    const [hasLoadedSuccessfully, setHasLoadedSuccessfully] = useState(false)
    const hasLoadedSuccessfullyRef = useRef(false)
    const previousAccountKeyRef = useRef(null)
    const requestIdRef = useRef(0)
    const isFocused = useIsFocused()
    const { t } = useTranslation()

    const fetchUserType = useCallback(() => {
        const email = userInfo?.email?.trim() || ''
        // id 是账号的真实稳定标识；email 仅作为旧数据/登录信息尚未完整时的兼容标识。
        // 这里不拼接、不生成任何虚假的 uid/user_id，避免把不同账号错误当成同一账号。
        const accountKey = String(userInfo?.id ?? email).trim()
        const accountChanged =
            previousAccountKeyRef.current != null && previousAccountKeyRef.current !== accountKey

        if (accountChanged) {
            // 账号切换不能沿用上一个账号的成功页面，必须重新通过准入检查。
            hasLoadedSuccessfullyRef.current = false
            setHasLoadedSuccessfully(false)
            setUserType(null)
            setLoadError(false)
        }
        previousAccountKeyRef.current = accountKey

        const requestId = ++requestIdRef.current

        if (!email) {
            setLoadError(true)
            setLoading(false)
            return
        }

        setLoading(true)
        getUserType({ email })
            .then((res) => {
                // 钱包 Tab 快速切换或账号切换时，旧请求可能晚于新请求返回；
                // 丢弃旧请求结果，避免旧账号的 userType 覆盖当前账号状态。
                if (requestId !== requestIdRef.current) return

                const nextUserType = res?.data?.userType
                if (nextUserType == null) {
                    throw new Error('check-user-type response missing userType')
                }
                setUserType(nextUserType)
                setLoadError(false)
                hasLoadedSuccessfullyRef.current = true
                setHasLoadedSuccessfully(true)
            })
            .catch((err) => {
                if (requestId !== requestIdRef.current) return

                console.log('获取用户来源失败', err)
                const statusCode = err?.response?.status
                const isTransientFailure =
                    statusCode == null ||
                    statusCode === 408 ||
                    statusCode === 429 ||
                    statusCode >= 500

                if (hasLoadedSuccessfullyRef.current && isTransientFailure) {
                    // XCard 已经成功显示过：这里按 stale-while-revalidate 处理。
                    // 保留旧 userType 和共享 WebView，让用户继续使用当前页面；
                    // 下一次切回钱包或手动重试时再重新请求，不把一次 429/网络抖动
                    // 放大成黑屏或错误页。
                    return
                }

                // 首次加载失败，或者已成功显示但本次是 401/403 等鉴权失败时，
                // 都不能继续保留旧 XCard；清掉成功标记并显示失败重试页，避免
                // 旧登录态页面继续暴露在当前账号下。
                hasLoadedSuccessfullyRef.current = false
                setHasLoadedSuccessfully(false)
                setUserType(null)
                setLoadError(true)
            })
            .finally(() => {
                if (requestId !== requestIdRef.current) return
                setLoading(false)
            })
    }, [userInfo?.email, userInfo?.id])

    useEffect(() => {
        if (!isFocused) return
        fetchUserType()
    }, [isFocused, fetchUserType])

    useEffect(() => {
        if (!isFocused || hasLoadedSuccessfully || (!loadError && userType != null)) return

        // 共享 WebView 是全局绝对定位层。原生准入接口失败或尚未完成时主动隐藏，
        // 避免旧 XCard WebView 继续覆盖在原生 loading/首次失败重试页上形成黑屏。
        // 已经成功显示过的页面不执行 hide，保证刷新失败时继续保留 XCard。
        webviewControl.hide()
    }, [isFocused, hasLoadedSuccessfully, loadError, userType])

    // 首次加载没有成功页面时，才显示原生 loading/失败重试页。
    // 成功显示过后，即使本次刷新请求失败，也继续走下面的 userType 渲染分支，
    // 从而保留已有 XCard，而不是闪成黑屏或错误页。
    if (!hasLoadedSuccessfully && (loadError || userType == null)) {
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
