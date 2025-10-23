import React, { useEffect } from 'react'
import { themes } from '@/theme/theme.js'
import { View, useColorScheme, Text, TextInput } from 'react-native'
import { OverlayProvider } from '@gluestack-ui/overlay'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { AlertProvider } from '@/layout/AlertContext'
import { StatusBar } from 'expo-status-bar'
import { ToastProvider } from '@/hooks/useToast'
import * as Notifications from 'expo-notifications'
import {
    setTheme,
    setFollowTheSystem,
    setLanguage,
    setIsFirstOpenApp,
} from '@/store/slices/userslices'
import { useLocales } from 'expo-localization'
import { languageList } from '@/assets/locales/language'
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet'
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
    const { t, i18n } = useTranslation()
    const colorScheme = useColorScheme()
    const locale = useLocales()
    // console.log('[ colorScheme ] >', colorScheme, theme, followTheSystem)
    console.log('[ locale ] >', isFirstOpenApp, language, locale[0].languageCode)

    useEffect(() => {
        if (locale && locale.length > 0 && !isFirstOpenApp) {
            const found = languageList.find((item) => item.id === locale[0].languageCode)
            if (found) {
                i18n.changeLanguage(found.id)
                dispatch(setLanguage(found))
                dispatch(setIsFirstOpenApp(true))
            }
        } else {
            i18n.changeLanguage(language.id)
            console.log('[ GluestackUIProviderlanguage ] >', language)
        }
    }, [locale, language.id, isFirstOpenApp])

    useEffect(() => {
        if (followTheSystem == 'auto') {
            dispatch(setTheme(colorScheme))
        }
    }, [colorScheme, followTheSystem])

    // useEffect(() => {
    //     i18n.changeLanguage(language.id)
    // }, [])

    return (
        <View
            style={[
                themes[theme],
                {
                    flex: 1,
                    height: '100%',
                    width: '100%',
                },
                props.style,
            ]}
        >
            <AlertProvider>
                <BottomSheetModalProvider>
                    <OverlayProvider>
                        <ToastProvider>
                            <StatusBar
                                style={theme === 'dark' ? 'light' : 'dark'}
                                translucent={true}
                            />
                            {props.children}
                        </ToastProvider>
                    </OverlayProvider>
                </BottomSheetModalProvider>
            </AlertProvider>
        </View>
    )
}
