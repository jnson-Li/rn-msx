import { View, Text, TouchableOpacity } from 'react-native'
import { useNavigation } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { HStack, VStack } from '@/components/ui'
import Icon from '@/components/Icon'
import translations from '@/views/login/components/code-info'

const SafetyCenter = () => {
    const { t, i18n } = useTranslation()
    const navigation = useNavigation()
    const { userInfo } = useSelector((state) => state.user)
    const currentLang = i18n.language || 'en'
    const t_local = translations[currentLang] || translations.en

    const googleverificationHandler = () => {
        if (!userInfo?.two_fa_enabled) {
            navigation.push('Bind2FA')
        }
    }

    return (
        <View className="flex-1 bg-[--bg-color] px-4 pt-4">
            <VStack className="rounded-2xl border border-[--color-border-line]">
                <HStack className="items-center justify-between h-14 px-4">
                    <Text className="text-[14px] font-medium text-[--color-text]">
                        {t('stonks_email')}
                    </Text>
                    <Text className="text-[14px] font-normal text-[--color-text-weak]">
                        {userInfo?.email || '--'}
                    </Text>
                </HStack>

                <TouchableOpacity
                    onPress={() => {
                        navigation.push('VerificationCode', { type: 'change' })
                    }}
                >
                    <HStack className="items-center justify-between h-14 px-4 border-t border-[--color-border-line]">
                        <Text className="text-[14px] font-medium text-[--color-text]">
                            {t_local.security_login_password}
                        </Text>
                        <HStack className="items-center">
                            <Text className="text-[14px] font-normal text-[--color-text-weak]">
                                {t('security_modify')}
                            </Text>
                            <Icon
                                size={20}
                                className="text-[--color-text-weak]"
                                icon="&#xe657;"
                            />
                        </HStack>
                    </HStack>
                </TouchableOpacity>

                <TouchableOpacity onPress={googleverificationHandler}>
                    <HStack className="items-center justify-between h-14 px-4 border-t border-[--color-border-line]">
                        <Text className="text-[14px] font-medium text-[--color-text]">
                            {t_local.stonks_authenticator_app}
                        </Text>
                        <HStack className="items-center">
                            <Text className="text-[14px] font-normal text-[--color-text-weak]">
                                {userInfo?.two_fa_enabled ? t('status_bound') : t_local.security_unbound}
                            </Text>
                            <Icon
                                size={20}
                                className="text-[--color-text-weak]"
                                icon="&#xe657;"
                            />
                        </HStack>
                    </HStack>
                </TouchableOpacity>
            </VStack>
        </View>
    )
}
export default SafetyCenter
