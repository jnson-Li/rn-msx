import React, { useEffect } from 'react'
import { themes } from '@/theme/theme.js'
import { View, Platform } from 'react-native'
import { OverlayProvider } from '@gluestack-ui/overlay'
// import { ToastProvider } from '@gluestack-ui/toast'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { AlertProvider } from '@/layout/AlertContext'
import * as Updates from 'expo-updates'
import { StatusBar } from 'expo-status-bar'
import { ToastProvider } from '@/hooks/useToast'
export function GluestackUIProvider(props) {
    const theme = useSelector((state) => state.user.theme)
    const language = useSelector((state) => state.user.language)
    const dispatch = useDispatch()
    const { t, i18n } = useTranslation()
    async function checkForUpdates() {
        try {
            const update = await Updates.checkForUpdateAsync()
            console.log('OTA update information:', update)

            // if (update.isAvailable) {
            //     await Updates.fetchUpdateAsync()
            //     // 提示用户重启应用（或强制重启）Updates.downloadAsync()
            //     Updates.reloadAsync()
            // }
        } catch (error) {
            console.log('OTA 更新失败:', error)
        }
    }
    // useEffect(() => {
    //     checkForUpdates()
    // }, [])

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
