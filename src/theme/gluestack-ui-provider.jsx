import React, { useEffect } from 'react'
import { themes } from '@/theme/theme.js'
import { View, useColorScheme } from 'react-native'
import { OverlayProvider } from '@gluestack-ui/overlay'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { AlertProvider } from '@/layout/AlertContext'
import { StatusBar } from 'expo-status-bar'
import { ToastProvider } from '@/hooks/useToast'
import * as Notifications from 'expo-notifications'
import { setTheme, setFollowTheSystem } from '@/store/slices/userslices'

Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
})
export function GluestackUIProvider(props) {
    const { theme, followTheSystem } = useSelector((state) => state.user)
    const language = useSelector((state) => state.user.language)
    const dispatch = useDispatch()
    const { t, i18n } = useTranslation()
    const colorScheme = useColorScheme()
    // console.log('[ colorScheme ] >', colorScheme, theme, followTheSystem)
    useEffect(() => {
        if (followTheSystem == 'auto') {
            dispatch(setTheme(colorScheme))
        }
    }, [colorScheme, followTheSystem])

    useEffect(() => {
        i18n.changeLanguage(language.id)
    }, [language.id])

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
                <OverlayProvider>
                    <ToastProvider>
                        <StatusBar style={theme === 'dark' ? 'light' : 'dark'} translucent={true} />
                        {props.children}
                    </ToastProvider>
                </OverlayProvider>
            </AlertProvider>
        </View>
    )
}
