import React, { useRef, useEffect } from 'react'
import { View, Image, TouchableOpacity, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useNavigation } from '@react-navigation/native'
import { SafeAreaView } from 'react-native-safe-area-context'
import AppText from '@/components/AppText'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'
import LottieView from 'lottie-react-native'
import finsh_big from '@/assets/lottie/finish/big/finish_big.json'

// 业务与组件引用
import translations from './code-info'
import AppButton from '@/components/AppButton' // 参照 LoginComponents 使用的按钮组件

const styles = StyleSheet.create({
    safeArea: {
        paddingHorizontal: proportionalScale(16),
        paddingTop: proportionalVerticalScale(20),
    },
    successImage: {
        width: proportionalScale(180),
        height: proportionalScale(180),
    },
    title: {
        marginTop: proportionalVerticalScale(24),
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalVerticalScale(24),
    },
    description: {
        marginTop: proportionalVerticalScale(10),
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(20),
    },
    actionArea: {
        width: '100%',
        paddingBottom: proportionalVerticalScale(80),
    },
    actionButton: {
        height: proportionalVerticalScale(44),
        borderRadius: proportionalScale(22),
    },
    actionButtonText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(24),
    },
})

const LoginSuccess = () => {
    const navigation = useNavigation()
    const { t, i18n } = useTranslation()

    // 获取当前语言的翻译
    const currentLang = i18n.language || 'en'
    const t_local = translations[currentLang] || translations.en

    // 处理跳转首页
    const loginHandler = () => {
        navigation.reset({
            index: 0,
            routes: [{ name: 'BottomTabs' }],
        })
    }
    const animationRef = useRef(null)

    useEffect(() => {
        animationRef.current?.play()
    }, [])

    return (
        <SafeAreaView
            edges={['top', 'bottom']}
            className="flex-1 bg-[--bg-color] px-4"
            style={styles.safeArea}
        >
            {/* 主内容区：居中展示成功状态 */}
            <View className="items-center justify-center flex-1">
                <LottieView
                    ref={animationRef}
                    source={finsh_big}
                    style={styles.successImage}
                    resizeMode="contain"
                    autoPlay={false}
                    loop={false}
                />

                <AppText
                    className="mt-6 text-center text-[18px] font-medium text-[--color-text]"
                    style={styles.title}
                    fontFamily="medium"
                >
                    {t_local.stonks_welcome_join}
                </AppText>

                <AppText
                    className="mt-2 text-center text-[14px] text-[--color-text-weak]"
                    style={styles.description}
                    fontFamily="regular"
                >
                    {t_local.stonks_account_created_success}
                </AppText>
            </View>

            {/* 底部按钮区 */}
            <View className="w-full pb-20" style={styles.actionArea}>
                <AppButton
                    className="rounded-full"
                    type="green"
                    onPress={loginHandler}
                    style={styles.actionButton}
                    textStyle={styles.actionButtonText}
                >
                    {t('stonks_next_step')}
                </AppButton>
            </View>
        </SafeAreaView>
    )
}

export default LoginSuccess
