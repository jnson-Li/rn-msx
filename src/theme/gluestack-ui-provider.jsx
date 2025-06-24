import React, { useEffect } from 'react'
import { themes } from '@/theme/theme.js'
import { View, ViewProps } from 'react-native'
import { OverlayProvider } from '@gluestack-ui/overlay'
import { ToastProvider } from '@gluestack-ui/toast'
import { useSelector, useDispatch } from 'react-redux'
import { StatusBar } from 'expo-status-bar'
import { useTranslation } from 'react-i18next'

// export type ModeType = 'light' | 'dark' | 'system';

export function GluestackUIProvider({ mode = 'light', ...props }) {
    const theme = useSelector((state) => state.user.theme)
    const language = useSelector((state) => state.user.language)
    const dispatch = useDispatch()
    const { t, i18n } = useTranslation()

    // console.log('themeglu', theme)
    // console.log('age', age)

    useEffect(() => {
        i18n.changeLanguage(language)
    }, [language])

    return (
        <View style={[themes[theme], { flex: 1, height: '100%', width: '100%' }, props.style]}>
            <OverlayProvider>
                <StatusBar
                    style={theme === 'dark' ? 'light' : 'dark'}
                    backgroundColor={themes[theme].bgColor}
                />
                <ToastProvider>{props.children}</ToastProvider>
            </OverlayProvider>
        </View>
    )
}
