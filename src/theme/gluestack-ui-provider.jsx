import React, { useEffect } from 'react'
import { getPriceThemeVars, themes } from '@/theme/theme.js'
import { jsTheme } from './jstheme'
import { View, useColorScheme, Text, TextInput, Platform } from 'react-native'
import { OverlayProvider } from '@gluestack-ui/overlay'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { AlertProvider } from '@/layout/AlertContext'
import { StatusBar } from 'expo-status-bar'
import { ToastProvider } from '@/hooks/useToast.jsx'
import * as SplashScreen from 'expo-splash-screen'
import * as NavigationBar from 'expo-navigation-bar'
import * as Notifications from 'expo-notifications'
import {
    setTheme,
    setLanguage,
    setIsFirstOpenApp,
    setPriceColorMode,
} from '@/store/slices/userslices'
import { useLocales } from 'expo-localization'
import { languageList } from '@/assets/locales/language'
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight'
import { setKeyboardHeight } from '@/store/slices/globleslices'
import { getPriceColorModeConfig } from '@/utils/priceColorMode'
import useRefreshUserProfile from '@/hooks/useRefreshUserProfile'
/**
 * 把 expo-localization 返回的语种映射到 {@link languageList} 的项。
 *
 * 部分机型返回的 languageCode / languageTag 与列表 id 不完全一致（例如 zh-CN、zh-Hans-CN），
 *
 */
function resolveLanguageFromDeviceLocale(localeItem) {
    if (!localeItem) return null

    const code = (localeItem.languageCode || '').toLowerCase()
    const tag = (localeItem.languageTag || '').replace(/_/g, '-').toLowerCase()
    const region = (localeItem.regionCode || '').toUpperCase()

    // 中文单独处理：languageCode 经常是 zh，要靠地区或 tag 区分繁简
    if (code === 'zh' || tag.startsWith('zh-')) {
        const traditional =
            tag.includes('-tw') ||
            tag.includes('-hk') ||
            tag.includes('-mo') ||
            tag.includes('hant') ||
            region === 'TW' ||
            region === 'HK' ||
            region === 'MO'

        if (traditional) {
            return languageList.find((item) => item.id === 'zh_TW') ?? null
        }
        return languageList.find((item) => item.id === 'zh') ?? null
    }

    // 与列表 id 完全一致（en、ko、ja、ru 等）
    const exact = languageList.find((item) => item.id.toLowerCase() === code)
    if (exact) return exact

    // 其它 BCP47：用主语言子标签再试（如 en-US -> en）
    const primary = (tag.split('-')[0] || code).toLowerCase()
    if (!primary) return null
    return languageList.find((item) => item.id.toLowerCase() === primary) ?? null
}

SplashScreen.preventAutoHideAsync()
if (Text.defaultProps == null) Text.defaultProps = {}
Text.defaultProps.allowFontScaling = false

if (TextInput.defaultProps == null) TextInput.defaultProps = {}
TextInput.defaultProps.allowFontScaling = false
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
})
export function GluestackUIProvider(props) {
    const {
        theme,
        followTheSystem,
        language,
        isFirstOpenApp,
        priceColorMode,
        priceColorConfig,
        isLoggedIn,
    } = useSelector((state) => state.user)
    const dispatch = useDispatch()
    const { i18n } = useTranslation()
    const colorScheme = useColorScheme()
    const locale = useLocales()
    useEffect(() => {
        if (!isFirstOpenApp) {
            dispatch(setTheme('dark'))
        }
    }, [])
    const refreshUserProfile = useRefreshUserProfile()
    // 跟随系统：当用户选择“跟随系统”时，把 Redux 的 theme 同步到系统亮/暗，
    useEffect(() => {
        if (followTheSystem !== 'auto') return
        if (!colorScheme) return
        if (theme === colorScheme) return
        dispatch(setTheme(colorScheme))
    }, [followTheSystem, colorScheme, theme, dispatch])

    useEffect(() => {
        const resolvedConfig = getPriceColorModeConfig(priceColorMode, theme)
        if (
            priceColorConfig?.upColor === resolvedConfig.upColor &&
            priceColorConfig?.downColor === resolvedConfig.downColor
        ) {
            return
        }

        dispatch(setPriceColorMode(priceColorMode))
    }, [dispatch, priceColorConfig?.downColor, priceColorConfig?.upColor, priceColorMode, theme])

    console.log('[ colorScheme ] >', colorScheme, theme, followTheSystem)
    // console.log('[ locale ] >', isFirstOpenApp, language, locale)
    useEffect(() => {
        if (Platform.OS !== 'android') return
        ;(async () => {
            try {
                await NavigationBar.setBackgroundColorAsync(theme == 'dark' ? '#000000' : '#fffff')
            } catch (e) {
                console.log('NavigationBar error:', e)
            }
        })()
    }, [theme])
    // isFirstOpenApp === false：尚未按系统语言做过「首轮」同步，用系统 locale 写 Redux + i18n
    // isFirstOpenApp === true：后续只跟随 Redux（用户在设置里改语言等）
    useEffect(() => {
        const initLanguage = async () => {
            try {
                if (locale && locale.length > 0 && !isFirstOpenApp) {
                    const found = resolveLanguageFromDeviceLocale(locale[0])
                    if (found) {
                        i18n.changeLanguage(found.id)
                        dispatch(setLanguage(found))
                        await AsyncStorage.setItem('language', JSON.stringify(found))
                        dispatch(setIsFirstOpenApp(true))
                    } else {
                        // 系统语言不在支持列表时不能再「什么都不做」：否则 isFirstOpenApp 一直为 false，
                        // 会反复进分支且永远不 dispatch setLanguage，部分机型会一直停留在初始 en。
                        i18n.changeLanguage(language.id)
                        await AsyncStorage.setItem('language', JSON.stringify(language))
                        dispatch(setIsFirstOpenApp(true))
                    }
                } else {
                    i18n.changeLanguage(language.id)
                    await AsyncStorage.setItem('language', JSON.stringify(language))
                    console.log('[ GluestackUIProviderlanguage ] >', language)
                }
            } catch (error) {
                console.error('Error setting language:', error)
            }
        }

        initLanguage()
    }, [locale, language.id, isFirstOpenApp])

    const keyboardHeight = useKeyboardHeight()

    useEffect(() => {
        dispatch(setKeyboardHeight(keyboardHeight))
    }, [keyboardHeight])

    const getUserProfile = async () => {
        if (!isLoggedIn) return
        await refreshUserProfile()
    }

    useEffect(() => {
        getUserProfile()
    }, [isLoggedIn])

    return (
        <View
            style={[
                themes[theme],
                getPriceThemeVars(priceColorConfig),
                {
                    flex: 1,
                    height: '100%',
                    width: '100%',
                    backgroundColor: jsTheme[theme].bgColor,
                },
                props.style,
            ]}
        >
            <ToastProvider>
                <AlertProvider>
                    <OverlayProvider>
                        <BottomSheetModalProvider>
                            <StatusBar
                                style={theme === 'dark' ? 'light' : 'dark'}
                                translucent={true}
                            />
                            {props.children}
                        </BottomSheetModalProvider>
                    </OverlayProvider>
                </AlertProvider>
            </ToastProvider>
        </View>
    )
}
