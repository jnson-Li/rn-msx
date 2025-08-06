import React, { useEffect } from 'react'
import { themes } from '@/theme/theme.js'
import { View, Platform } from 'react-native'
import { OverlayProvider } from '@gluestack-ui/overlay'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { AlertProvider } from '@/layout/AlertContext'
import { StatusBar } from 'expo-status-bar'
import { ToastProvider } from '@/hooks/useToast'
import * as MediaLibrary from 'expo-media-library'

export function GluestackUIProvider(props) {
    const theme = useSelector((state) => state.user.theme)
    const language = useSelector((state) => state.user.language)
    const dispatch = useDispatch()
    const { t, i18n } = useTranslation()
    const [status, requestPermission] = MediaLibrary.usePermissions()

    const checkHandle = () => {
        if (status === null) {
            requestPermission()
        }
    }
    useEffect(() => {
        checkHandle()
    }, [])

    useEffect(() => {
        i18n.changeLanguage(language)
    }, [language])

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
