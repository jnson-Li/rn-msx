import React, { useEffect } from 'react'
import { View, Text, Image, TouchableOpacity, SafeAreaView } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useNavigation } from '@react-navigation/native'
import LoginBack from '@/assets/icon/LoginBack'
import { HStack, VStack } from '@/components/ui'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

// 业务与组件引用
import translations from './code-info'
import AppButton from '@/components/AppButton' // 参照 LoginComponents 使用的按钮组件

const LoginSuccess = () => {
    const navigation = useNavigation()
    const { t, i18n } = useTranslation()
    const insets = useSafeAreaInsets()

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

    return (
        <SafeAreaView
            className="flex-1 p-4  bg-[--bg-color]"
            style={{ paddingBottom: insets.bottom, paddingTop: insets.top + 20 }}
        >
            <HStack className="items-center justify-start w-full">
                <TouchableOpacity onPress={() => (step > 1 ? setStep(step - 1) : goToLogin())}>
                    <LoginBack />
                </TouchableOpacity>
            </HStack>
            {/* 主内容区：居中展示成功状态 */}
            <View className="items-center justify-center flex-1">
                <Image
                    source={{
                        uri: 'https://mystonks.org/files/uploads/activity/20260212/2fc92be0637d4ea6a0fad6381c3561a6.png',
                    }}
                    style={{ width: 180, height: 180 }}
                    resizeMode="contain"
                />

                <Text className="mt-6 text-center text-[18px] font-medium text-[--color-text]">
                    {t_local.stonks_welcome_join}
                </Text>

                <Text className="mt-2 text-center text-[14px] text-[--color-text-weak]">
                    {t_local.stonks_account_created_success}
                </Text>
            </View>

            {/* 底部按钮区 */}
            <View className="w-full pb-20">
                <AppButton type="primary" onPress={loginHandler}>
                    {t('stonks_next_step')}
                </AppButton>
            </View>
        </SafeAreaView>
    )
}

export default LoginSuccess
