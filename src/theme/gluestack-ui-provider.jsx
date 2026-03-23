import React, { useEffect } from 'react'
import { themes } from '@/theme/theme.js'
import { jsTheme } from './jstheme'
import {
    View,
    useColorScheme,
    Text,
    TextInput,
    Platform,
} from 'react-native'
import { OverlayProvider } from '@gluestack-ui/overlay'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { AlertProvider } from '@/layout/AlertContext'
import { StatusBar } from 'expo-status-bar'
import { ToastProvider } from '@/hooks/useToast'
import * as SplashScreen from 'expo-splash-screen'
import * as NavigationBar from 'expo-navigation-bar'
import * as Notifications from 'expo-notifications'
import {
    setTheme,
    setLanguage,
    setIsFirstOpenApp,
} from '@/store/slices/userslices'
import { useLocales } from 'expo-localization'
import { languageList } from '@/assets/locales/language'
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight'
import { setKeyboardHeight } from '@/store/slices/globleslices'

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
    const { theme, followTheSystem, language, isFirstOpenApp } = useSelector((state) => state.user)
    const dispatch = useDispatch()
    const { i18n } = useTranslation()
    const colorScheme = useColorScheme()
    const locale = useLocales()
    useEffect(() => {
        if (!isFirstOpenApp) {
            dispatch(setTheme('dark'))
        }
    }, [])

    // 跟随系统：当用户选择“跟随系统”时，把 Redux 的 theme 同步到系统亮/暗，
    useEffect(() => {
        if (followTheSystem !== 'auto') return
        if (!colorScheme) return
        if (theme === colorScheme) return
        dispatch(setTheme(colorScheme))
    }, [followTheSystem, colorScheme, theme, dispatch])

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
    useEffect(() => {
        const initLanguage = async () => {
            try {
                if (locale && locale.length > 0 && !isFirstOpenApp) {
                    const found = languageList.find((item) => item.id === locale[0].languageCode)
                    if (found) {
                        i18n.changeLanguage(found.id)
                        dispatch(setLanguage(found))
                        await AsyncStorage.setItem('language', JSON.stringify(found))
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

    return (
        <View
            style={[
                themes[theme],
                {
                    flex: 1,
                    height: '100%',
                    width: '100%',
                    backgroundColor: jsTheme[theme].bgColor,
                },
                props.style,
            ]}
        >
            <AlertProvider>
                <OverlayProvider>
                    <ToastProvider>
                        <BottomSheetModalProvider>
                            <StatusBar
                                style={theme === 'dark' ? 'light' : 'dark'}
                                translucent={true}
                            />
                            {props.children}
                        </BottomSheetModalProvider>
                    </ToastProvider>
                </OverlayProvider>
            </AlertProvider>
        </View>
    )
}
