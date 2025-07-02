import React, { useEffect } from 'react'
import { themes } from '@/theme/theme.js'
import { View, ViewProps } from 'react-native'
import { OverlayProvider } from '@gluestack-ui/overlay'
import { ToastProvider } from '@gluestack-ui/toast'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { AlertProvider } from '@/layout/AlertContext'

export function GluestackUIProvider(props) {
    const theme = useSelector((state) => state.user.theme)
    const language = useSelector((state) => state.user.language)
    const dispatch = useDispatch()
    const { t, i18n } = useTranslation()

    useEffect(() => {
        i18n.changeLanguage(language)
    }, [language])

    return (
        <View style={[themes[theme], { flex: 1, height: '100%', width: '100%' }, props.style]}>
            <AlertProvider>
                <OverlayProvider>
                    <ToastProvider>{props.children}</ToastProvider>
                </OverlayProvider>
            </AlertProvider>
        </View>
    )
}
