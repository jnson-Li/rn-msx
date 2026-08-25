/**
 * WebGame 页面入口
 *
 * 路由参数（route.params）:
 *   appId  {string}  开放平台应用 ID（必填）
 *   uri    {string}  H5 游戏地址（可选；未提供时从 /apps/:appId extraInfo 读取）
 *   title  {string}  顶部标题（可选；优先使用接口返回的应用名称，其次使用该参数）
 *   theme  {string}  主题 dark | light（可选；见 PREFER_APP_THEME 与 resolveDisplayTheme）
 *
 * 跳转示例（banner link_url）:
 *   app://navigate/WebGame?appId=game_fifa2026&title=世界杯预测
 */

import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { Image } from 'expo-image'
import CloseXIcon from '@/assets/icon/CloseXIcon'
import { GameWebView } from './GameWebView'
import { jsTheme } from '@/theme/jstheme'
import { fetchAppDetail, getLanguageId } from './sdk/openPlatformClient'
import { rewriteAccessibleH5Url, resolveWebGameApiBaseURL } from '@/utils/agentDomainSelector'

const OPEN_PLATFORM_PATHS = {
    // local test
    // baseUrl: 'http://192.168.1.100:3000/open-api',
    appDetailPath: '/apps',
}

async function getOpenPlatformConfig() {
    const apiBase = await resolveWebGameApiBaseURL()
    return {
        ...OPEN_PLATFORM_PATHS,
        baseUrl: `${apiBase}/open-api`,
    }
}

/**
 * 主题优先级开关（后续可改为从 extraInfo / 接口读取后写入 preferAppTheme state）
 * - true：以 App 用户主题（Redux user.theme）为准
 * - false：extraInfo.theme > 路由 theme > 默认 dark
 */
const PREFER_APP_THEME = true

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

/** extraInfo 中读取应用配置主题 */
function resolveAppTheme(extraInfo) {
    if (!extraInfo?.theme || typeof extraInfo.theme !== 'string') return null
    const trimmed = extraInfo.theme.trim()
    if (!trimmed) return null
    return normalizeTheme(trimmed)
}

/** extraInfo 中读取是否优先使用 App 主题（未配置时回退 PREFER_APP_THEME） */
function resolvePreferAppTheme(extraInfo) {
    if (typeof extraInfo?.preferAppTheme === 'boolean') {
        return extraInfo.preferAppTheme
    }
    return PREFER_APP_THEME
}

function resolveDisplayTheme({ preferAppTheme, appUserTheme, appTheme, paramTheme }) {
    if (preferAppTheme) {
        return normalizeTheme(appUserTheme)
    }
    return appTheme ?? normalizeTheme(paramTheme)
}

function appendH5QueryParams(uri, { language, theme } = {}) {
    if (!uri) return uri

    const params = new URLSearchParams()
    params.set('language', language || 'en')
    params.set('theme', normalizeTheme(theme))

    const qs = params.toString()
    const separator = uri.includes('?') ? '&' : '?'
    return `${uri}${separator}${qs}&t=${Date.now()}`
}

export default function WebGameIndex() {
    const { t } = useTranslation()
    const navigation = useNavigation()
    const route = useRoute()
    const { appId, uri: paramUri, title: paramTitle, theme: paramTheme } = route.params ?? {}
    const appUserTheme = useSelector((state) => state.user.theme)

    const [h5Uri, setH5Uri] = useState(paramUri ?? null)
    const [appTitle, setAppTitle] = useState('')
    const [appIconUrl, setAppIconUrl] = useState('')
    const [appTheme, setAppTheme] = useState(null)
    const [preferAppTheme, setPreferAppTheme] = useState(PREFER_APP_THEME)
    const [loading, setLoading] = useState(Boolean(appId))
    const [errorKey, setErrorKey] = useState(null)

    const displayTitle = useMemo(
        () => appTitle?.trim() || paramTitle?.trim() || '',
        [appTitle, paramTitle],
    )

    const displayTheme = useMemo(
        () =>
            resolveDisplayTheme({
                preferAppTheme,
                appUserTheme,
                appTheme,
                paramTheme,
            }),
        [preferAppTheme, appUserTheme, appTheme, paramTheme],
    )

    const themeColors = useMemo(() => jsTheme[displayTheme], [displayTheme])

    useLayoutEffect(() => {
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
    }, [displayTitle, displayTheme, navigation, themeColors])

    useEffect(() => {
        if (!appId) {
            setErrorKey('web_game_missing_app_id')
            setLoading(false)
            return
        }

        setLoading(true)
        setErrorKey(null)

        let cancelled = false

        async function loadAppDetail() {
            try {
                const detail = await fetchAppDetail(await getOpenPlatformConfig(), appId)
                if (cancelled) return

                if (detail?.name) {
                    // 优先使用后台配置标题
                    setAppTitle(displayTitle || detail.name)
                }

                if (detail?.iconUrl) {
                    setAppIconUrl(detail.iconUrl)
                }

                const preferAppThemeValue = resolvePreferAppTheme(detail?.extraInfo)
                setPreferAppTheme(preferAppThemeValue)

                const resolvedTheme = resolveAppTheme(detail?.extraInfo)
                if (resolvedTheme) {
                    setAppTheme(resolvedTheme)
                }

                const resolved = paramUri || resolveH5Uri(detail.extraInfo)

                if (!resolved) {
                    setErrorKey('web_game_missing_h5_url')
                } else {
                    const rewrittenUri = await rewriteAccessibleH5Url(resolved)
                    if (cancelled) return

                    const language = await getLanguageId()
                    if (cancelled) return
                    const theme = resolveDisplayTheme({
                        preferAppTheme: preferAppThemeValue,
                        appUserTheme,
                        appTheme: resolvedTheme,
                        paramTheme,
                    })

                    setH5Uri(appendH5QueryParams(rewrittenUri, { language, theme }))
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
            <View style={[styles.center, { backgroundColor: themeColors.bgColor }]}>
                <Image source={{ uri: appIconUrl }} style={styles.appIcon} />
                <Text style={styles.appTitle}>{displayTitle}</Text>
                <ActivityIndicator size="large" color="#4F46E5" />
                <Text style={styles.loadingText}>{t('web_game_loading_app_info')}</Text>
            </View>
        )
    }

    if (errorKey) {
        return (
            <View style={[styles.center, { backgroundColor: themeColors.bgColor }]}>
                <Text style={styles.errorTitle}>{t('web_game_cannot_open_game')}</Text>
                <Text style={styles.errorMessage}>{t(errorKey)}</Text>
            </View>
        )
    }

    if (!h5Uri) {
        return null
    }
    console.log('h5Uri>>>>>>>>>>>>>>>>>', h5Uri)
    // return <GameWebView appId={appId} uri={h5Uri} onBack={() => navigation.goBack()} />
    // 测试url 禁止删除替换
    return (
        <View style={[styles.container, { backgroundColor: themeColors.bgColor }]}>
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
