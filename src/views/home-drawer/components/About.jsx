import { useState, useEffect } from 'react'
import { Input, InputField, HStack, VStack } from '@/components/ui'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import { Text, Pressable, View } from 'react-native'
import { useToast } from '@/hooks/useToast.jsx'
import { useTranslation } from 'react-i18next'
import Icon from '@/components/Icon'
import { Image } from 'expo-image'
import iconbg from '../../../../assets/iconbg.png'
import TermService from '../../login/components/TermService'
import PrivacyProtection from '../../login/components/PrivacyProtection'
import pkg from '../../../../package.json'
import {
    getCurrentUpdateInfo,
    getLastAppliedUpdateInfo,
    formatUpdateDisplayLabel,
    shouldShowEasUpdateIndicator,
} from '@/utils/easUpdate'

const About = () => {
    const { t, i18n } = useTranslation()

    const [confirmSendModule, setConfirmSendModule] = useState(false)
    const [PrivacyProtectionModule, setPrivacyProtectionModule] = useState(false)
    const [updateInfo, setUpdateInfo] = useState(() => ({
        current: getCurrentUpdateInfo(),
        lastApplied: null,
    }))

    useEffect(() => {
        if (!shouldShowEasUpdateIndicator) return

        let disposed = false

        const loadUpdateInfo = async () => {
            const lastApplied = await getLastAppliedUpdateInfo()

            if (disposed) return

            setUpdateInfo({
                current: getCurrentUpdateInfo(),
                lastApplied,
            })
        }

        loadUpdateInfo()

        return () => {
            disposed = true
        }
    }, [])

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
                {shouldShowEasUpdateIndicator && (
                    <>
                        <Text className="text-[--color-text-subtle] mt-2 text-[12px]">
                            update {formatUpdateDisplayLabel(updateInfo.current)}
                        </Text>
                        <Text className="text-[--color-text-subtle] text-[12px]">
                            channel {updateInfo.current.channel || 'default'}
                        </Text>
                        <Text className="text-[--color-text-subtle] text-[12px]">
                            {updateInfo.lastApplied?.applied
                                ? `last applied ${formatUpdateDisplayLabel(updateInfo.lastApplied.currentInfo)}`
                                : 'last applied none'}
                        </Text>
                    </>
                )}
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
                <Pressable onPress={() => setConfirmSendModule(true)}>
                    <Text className="text-[--color-text] text-[12px]">{t('login_foot_tip2')}</Text>
                </Pressable>
                <Text className="text-[--color-text-weak] text-[12px]">{t('login_foot_tip3')}</Text>
                <Pressable onPress={() => setPrivacyProtectionModule(true)}>
                    <Text className="text-[--color-text] text-[12px]">{t('login_foot_tip4')}</Text>
                </Pressable>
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
