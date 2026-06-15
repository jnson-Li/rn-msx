/**
 * WebGame 页面入口
 *
 * 路由参数（route.params）:
 *   appId  {string}  开放平台应用 ID（必填）
 *   uri    {string}  H5 游戏地址（可选；未提供时从 /apps/:appId extraInfo 读取）
 *   title  {string}  顶部标题（可选；优先使用接口返回的应用名称，其次使用该参数）
 *   theme  {string}  划转弹窗主题 dark | light（可选；优先使用 extraInfo.theme，其次使用该参数，默认 dark）
 *
 * 跳转示例（banner link_url）:
 *   app://navigate/WebGame?appId=game_fifa2026&title=世界杯预测
 */

import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { Image } from 'expo-image'
import CloseXIcon from '@/assets/icon/CloseXIcon'
import { GameWebView } from './GameWebView'
import { jsTheme } from '@/theme/jstheme'
import { fetchAppDetail, getLanguageId } from './sdk/openPlatformClient'

const BASE_API_URL = (process.env.EXPO_PUBLIC_VITE_API_PATH ?? '').replace(/\/+$/, '')

const OPEN_PLATFORM_CONFIG = {
    baseUrl: `${BASE_API_URL}/open-api`,
    // local test
    // baseUrl: 'http://192.168.1.100:3000/open-api',
    appDetailPath: '/apps',
}

/** extraInfo 中读取 H5 地址，优先级：webUrl > uri > homeUrl > h5Url */
function resolveH5Uri(extraInfo) {
    if (!extraInfo) return null
    return extraInfo.webUrl || extraInfo.uri || extraInfo.homeUrl || extraInfo.h5Url || null
}

/** 归一化主题为 dark | light，非法值回退 dark */
function normalizeTheme(value) {
    if (typeof value !== 'string') return 'dark'
    const normalized = value.trim().toLowerCase()
    return normalized === 'light' ? 'light' : 'dark'
}

/** extraInfo 中读取划转弹窗主题 */
function resolveAppTheme(extraInfo) {
    if (!extraInfo?.theme || typeof extraInfo.theme !== 'string') return null
    const trimmed = extraInfo.theme.trim()
    if (!trimmed) return null
    return normalizeTheme(trimmed)
}

function appendLanguageParam(uri, language) {
    if (!uri) return uri
    const separator = uri.includes('?') ? '&' : '?'
    return `${uri}${separator}language=${encodeURIComponent(language || 'en')}`
}

export default function WebGameIndex() {
    const { t } = useTranslation()
    const navigation = useNavigation()
    const route = useRoute()
    const { appId, uri: paramUri, title: paramTitle, theme: paramTheme } = route.params ?? {}

    const [h5Uri, setH5Uri] = useState(paramUri ?? null)
    const [appTitle, setAppTitle] = useState('')
    const [appIconUrl, setAppIconUrl] = useState('')
    const [appTheme, setAppTheme] = useState(null)
    const [loading, setLoading] = useState(!paramUri)
    const [errorKey, setErrorKey] = useState(null)

    const displayTitle = useMemo(
        () => appTitle?.trim() || paramTitle?.trim() || '',
        [appTitle, paramTitle],
    )

    const displayTheme = useMemo(
        () => appTheme ?? normalizeTheme(paramTheme),
        [appTheme, paramTheme],
    )

    useLayoutEffect(() => {
        const themeColors = jsTheme[displayTheme]
        navigation.setOptions({
            headerStyle: { backgroundColor: themeColors.bgColor },
            headerTintColor: themeColors.colorText,
            gestureEnabled: false,
            headerLeft: () =>
                displayTitle ? (
                    <Text
                        numberOfLines={1}
                        style={[styles.headerTitle, { color: themeColors.colorText }]}
                    >
                        {displayTitle}
                    </Text>
                ) : (
                    <View />
                ),
            headerTitle: () => null,
            headerRight: () => (
                <Pressable
                    onPress={() => navigation.goBack()}
                    style={[
                        styles.closeBtn,
                        {
                            borderColor: themeColors.colorBorderHeader3,
                            backgroundColor: themeColors.colorBgRh,
                        },
                    ]}
                    hitSlop={8}
                >
                    <CloseXIcon fill={themeColors.colorIcon} />
                </Pressable>
            ),
        })
    }, [displayTitle, displayTheme, navigation])

    useEffect(() => {
        if (!appId) {
            setErrorKey('web_game_missing_app_id')
            setLoading(false)
            return
        }

        if (paramUri) {
            return
        }

        setLoading(true)
        setErrorKey(null)

        let cancelled = false

        async function loadAppDetail() {
            try {
                const detail = await fetchAppDetail(OPEN_PLATFORM_CONFIG, appId)
                if (cancelled) return

                if (detail?.name) {
                    setAppTitle(detail.name)
                }

                if (detail?.iconUrl) {
                    setAppIconUrl(detail.iconUrl)
                }

                const resolvedTheme = resolveAppTheme(detail?.extraInfo)
                if (resolvedTheme) {
                    setAppTheme(resolvedTheme)
                }

                const resolved = resolveH5Uri(detail.extraInfo)
                if (!resolved) {
                    setErrorKey('web_game_missing_h5_url')
                } else {
                    const language = await getLanguageId()
                    if (cancelled) return
                    setH5Uri(appendLanguageParam(resolved, language))
                }
            } catch (err) {
                if (cancelled) return
                console.warn('[WebGameIndex] fetchAppDetail error:', err)
                setErrorKey('web_game_load_app_failed')
            } finally {
                if (cancelled) return
                setLoading(false)
            }
        }

        void loadAppDetail()
        return () => {
            cancelled = true
        }
    }, [appId, paramUri])

    if (loading) {
        return (
            <View style={styles.center}>
                <Image source={{ uri: appIconUrl }} style={styles.appIcon} />
                <Text style={styles.appTitle}>{displayTitle}</Text>
                <ActivityIndicator size="large" color="#4F46E5" />
                <Text style={styles.loadingText}>{t('web_game_loading_app_info')}</Text>
            </View>
        )
    }

    if (errorKey) {
        return (
            <View style={styles.center}>
                <Text style={styles.errorTitle}>{t('web_game_cannot_open_game')}</Text>
                <Text style={styles.errorMessage}>{t(errorKey)}</Text>
            </View>
        )
    }

    if (!h5Uri) {
        return null
    }

    // return <GameWebView appId={appId} uri={h5Uri} onBack={() => navigation.goBack()} />
    // 测试url 禁止删除替换
    return (
        <View style={styles.container}>
            <GameWebView
                appId={appId}
                // uri={'https://fifa.test9529.xyz/demo.html?v=1005'}
                uri={h5Uri}
                theme={displayTheme}
                onBack={() => navigation.goBack()}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    headerTitle: {
        fontSize: 16,
        fontWeight: '600',
        maxWidth: 260,
    },
    closeBtn: {
        minWidth: 40,
        height: 28,
        paddingHorizontal: 12,
        borderRadius: 14,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 24,
        backgroundColor: '#000',
    },
    appTitle: {
        color: '#C0C8DD',
        fontSize: 16,
        fontWeight: '600',
        marginTop: 12,
    },
    appIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
    },
    loadingText: {
        marginTop: 12,
        fontSize: 14,
        color: '#999',
    },
    errorTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#111',
        marginBottom: 10,
    },
    errorMessage: {
        fontSize: 14,
        color: '#666',
        textAlign: 'center',
        lineHeight: 20,
    },
})
