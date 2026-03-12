import { useState, useEffect } from 'react'
import { Input, InputField, HStack, VStack } from '@/components/ui'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import { Text, TouchableOpacity, View } from 'react-native'
import { useToast } from '@/hooks/useToast.jsx'
import { useTranslation } from 'react-i18next'
import Icon from '@/components/Icon'
import { Image } from 'expo-image'
import iconbg from '../../../../assets/iconbg.png'
import TermService from '../../login/components/TermService'
import PrivacyProtection from '../../login/components/PrivacyProtection'
import pkg from '../../../../package.json'

const About = () => {
    const { t, i18n } = useTranslation()

    const [confirmSendModule, setConfirmSendModule] = useState(false)
    const [PrivacyProtectionModule, setPrivacyProtectionModule] = useState(false)

    const confirmSendModuleClose = () => {
        setConfirmSendModule(false)
    }
    const PrivacyProtectionClose = () => {
        setPrivacyProtectionModule(false)
    }
    return (
        <View className="flex-1  bg-[--bg-color]">
            <VStack className="items-center justify-center w-full h-1/2 ">
                <Image
                    source={iconbg}
                    style={{
                        width: 100,
                        height: 100,
                        borderRadius: 10,
                    }}
                    contentFit="contain"
                />
                <Text className="text-[--color-text] mt-2 text-lg font-bold">MSX</Text>
                <Text className="text-[--color-text] text-lg">version {pkg.version}</Text>
            </VStack>

            <HStack
                className="flex-wrap items-center justify-center"
                style={{
                    position: 'absolute',
                    bottom: 100,
                    left: 14,
                    width: '90%',
                }}
            >
                <Text className="text-[--color-text-weak] text-[12px]">{t('login_foot_tip1')}</Text>
                <TouchableOpacity onPress={() => setConfirmSendModule(true)}>
                    <Text className="text-[--color-text] text-[12px]">{t('login_foot_tip2')}</Text>
                </TouchableOpacity>
                <Text className="text-[--color-text-weak] text-[12px]">{t('login_foot_tip3')}</Text>
                <TouchableOpacity onPress={() => setPrivacyProtectionModule(true)}>
                    <Text className="text-[--color-text] text-[12px]">{t('login_foot_tip4')}</Text>
                </TouchableOpacity>
            </HStack>
            <TermService
                confirmSendModule={confirmSendModule}
                confirmSendModuleClose={confirmSendModuleClose}
            />
            <PrivacyProtection
                PrivacyProtectionModule={PrivacyProtectionModule}
                PrivacyProtectionClose={PrivacyProtectionClose}
            />
        </View>
    )
}
export default About
