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
const About = () => {
    const { t, i18n } = useTranslation()

    const handleNavigate = async (to) => {
        try {
            switch (to) {
                case '1':
                    await Linking.openURL(`https://msx.com/term-service`)
                    break
                case '2':
                    await Linking.openURL(`https://msx.com/privacy-protection`)
                    break
                default:
                    break
            }
        } catch (error) {
            console.error('隐私条款跳转失败:', error)
        }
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
                <Text className="text-[--color-text] mt-2 text-lg font-bold">My Stonks</Text>
                <Text className="text-[--color-text] text-lg">version 1.0.0</Text>
            </VStack>

            <HStack
                className="flex-wrap items-center justify-center w-full"
                style={{
                    position: 'absolute',
                    bottom: 100,
                    left: 14,
                }}
            >
                <Text className="text-[--color-text-weak] text-[12px]">
                    {t('login_foot_tip1')}{' '}
                </Text>
                <TouchableOpacity onPress={() => handleNavigate('1')}>
                    <Text className="text-[--color-text] text-[12px]">
                        {' '}
                        {t('login_foot_tip2')}{' '}
                    </Text>
                </TouchableOpacity>
                <Text className="text-[--color-text-weak] text-[12px]">
                    {' '}
                    {t('login_foot_tip3')}{' '}
                </Text>
                <TouchableOpacity onPress={() => handleNavigate('2')}>
                    <Text className="text-[--color-text] text-[12px]">
                        {' '}
                        {t('login_foot_tip4')}{' '}
                    </Text>
                </TouchableOpacity>
            </HStack>
        </View>
    )
}
export default About
