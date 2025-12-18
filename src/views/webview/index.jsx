import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import {
    BackHandler,
    ToastAndroid,
    Animated,
    Button,
    Platform,
    StyleSheet,
    Text,
    View,
} from 'react-native'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { useTranslation } from 'react-i18next'
import { useSelector, useDispatch } from 'react-redux'
import { WebView } from 'react-native-webview'
import { setTheme, setFollowTheSystem, setLanguage } from '@/store/slices/userslices'

import SafeArealayout from '@/layout/safe-area-layout'
function MsxWebView({ children }) {
    const webViewRef = useRef(null)
    const { theme, followTheSystem } = useSelector((state) => state.user)
    const dispatch = useDispatch()
    const [loading, setLoading] = useState(false)
    const { t, i18n } = useTranslation()

    const themeType = [
        {
            id: 'auto',
            title: t('follow_the_system'),
        },
        {
            id: 'light',
            title: t('daytime_mode'),
        },
        {
            id: 'dark',
            title: t('night_mode'),
        },
    ]

    const changeThemes = async (item) => {
        setLoading(true)
        try {
            await dispatch(setFollowTheSystem(item))
            if (item !== 'auto') {
                if (item === theme) return
                dispatch(setTheme(item))
            }
        } catch (error) {
            setLoading(false)

            console.error('Language change error:', error)
        } finally {
            setLoading(false)
        }
    }

    const changeLanguageHandler = async (item) => {
        setLoading(true)

        try {
            await i18n.changeLanguage(item.id)
            dispatch(setLanguage(item))
        } catch (error) {
            setLoading(false)

            console.error('Language change error:', error)
        }
    }
    const handleWebMessage = async (event) => {
        try {
            const { id, action, params } = JSON.parse(event.nativeEvent.data)
            switch (action) {
                case 'change_theme':
                    console.log('[ RN接收change_theme ] >', action, params)
                    changeThemes(params?.theme)
                    break

                case 'change_language':
                    console.log('[ RN接收change_language ] >', action, params)
                    changeLanguageHandler(params)
                    break

                default:
                    throw new Error('Unknown action')
            }
        } catch (err) {
            console.log('[ webViewerr ] >', err)
        }
    }

    return (
        <SafeArealayout>
            <KeyboardAwareScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ flex: 1 }}
                enableOnAndroid={true}
                keyboardOpeningTime={0}
                extraScrollHeight={0}
                keyboardShouldPersistTaps="handled"
            >
                <View style={[styles.container]}>
                    <WebView
                        ref={webViewRef}
                        source={{ uri: process.env.EXPO_PUBLIC_XCARD_API }}
                        style={styles.webview}
                        showsVerticalScrollIndicator={false}
                        bounces={false}
                        automaticallyAdjustContentInsets={false}
                        javaScriptEnabled
                        domStorageEnabled
                        onMessage={handleWebMessage}
                    />
                </View>
            </KeyboardAwareScrollView>
        </SafeArealayout>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    webview: {
        flex: 1,
        backgroundColor: 'transparent',
    },
})

export default MsxWebView
