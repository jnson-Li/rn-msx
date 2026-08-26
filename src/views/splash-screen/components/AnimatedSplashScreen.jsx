import React, { useEffect, useCallback, useRef } from 'react'
import { Text, View, Image, useColorScheme, StyleSheet } from 'react-native'
import { useFonts } from 'expo-font'
import { useNavigation } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { hideNativeSplashOnce } from '@/utils/native-splash'
import { jsTheme } from '@/theme/jstheme'

const SPLASH_DELAY_MS = 300
const LOGO_WIDTH = 136

const msxLogoLight = require('@/assets/images/msxLogo.png')
const msxLogoDark = require('@/assets/images/msxLogo_dark.png')

function AnimatedSplashScreen() {
    const navigation = useNavigation()
    const insets = useSafeAreaInsets()
    const { t } = useTranslation()
    const colorScheme = useColorScheme()
    const theme = colorScheme === 'dark' ? 'dark' : 'light'
    const palette = jsTheme[theme]
    const splashBg = theme === 'dark' ? '#000000' : '#ffffff'

    const hasHiddenNativeRef = useRef(false)
    const hasLaunchedRef = useRef(false)

    const [loaded, error] = useFonts({
        iconfont: require('@/assets/iconfont/iconfont.ttf'),
        androidFont: require('@/assets/fonts/NotoSansSC-Regular.ttf'),
        androidFontMedium: require('@/assets/fonts/NotoSansSCVariableFontwght.ttf'),
        TestMartinaPlantijn: require('@/assets/fonts/TestMartinaPlantijn.otf'),
        MaisonNeueMedium: require('@/assets/fonts/MaisonNeueMedium.otf'),
        MaisonNeueBook: require('@/assets/fonts/MaisonNeueBook.otf'),
        MaisonNeueDemi: require('@/assets/fonts/MaisonNeueDemi.otf'),
    })

    const dismissNativeSplash = useCallback(() => {
        if (hasHiddenNativeRef.current) return
        hasHiddenNativeRef.current = true
        hideNativeSplashOnce()
    }, [])

    const goHome = useCallback(() => {
        if (hasLaunchedRef.current) return
        hasLaunchedRef.current = true
        navigation.reset({
            index: 0,
            routes: [{ name: 'BottomTabs' }],
        })
    }, [navigation])

    useEffect(() => {
        dismissNativeSplash()
    }, [dismissNativeSplash])

    // 字体就绪后再短停一下进首页，避免首页字体闪一下
    useEffect(() => {
        if (!loaded && !error) return

        const timer = setTimeout(goHome, SPLASH_DELAY_MS)
        return () => clearTimeout(timer)
    }, [loaded, error, goHome])

    return (
        <View style={[styles.container, { backgroundColor: splashBg }]}>
            <Image
                source={theme === 'dark' ? msxLogoDark : msxLogoLight}
                style={styles.logo}
                resizeMode="contain"
                onLoad={dismissNativeSplash}
            />
            <Text
                style={[
                    styles.slogan,
                    {
                        color: palette.colorText,
                        bottom: 44 + insets.bottom,
                    },
                ]}
            >
                {t('stonks_brand_slogan')}
            </Text>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    logo: {
        width: LOGO_WIDTH,
        height: LOGO_WIDTH,
    },
    slogan: {
        position: 'absolute',
        left: 0,
        right: 0,
        fontSize: 14,
        textAlign: 'center',
    },
})

export default AnimatedSplashScreen
