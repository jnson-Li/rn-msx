import { useState, useEffect } from 'react'
import { Button, ButtonText, ButtonSpinner, ButtonIcon, ButtonGroup } from '@/components/ui/button'
import { Input, InputField, HStack, VStack } from '@/components/ui'
import { Card } from '@/components/ui/card'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import { Text, TouchableOpacity, View } from 'react-native'
import { sendEmailCode, emailLogin } from '@/api/auth'
import { useToast } from '@/hooks/useToast.jsx'
import { useTranslation } from 'react-i18next'
import { setBiometricIdentification, setValidatorApp } from '@/store/slices/userslices'
import Icon from '@/components/Icon'
import { Image } from 'expo-image'
import iconbg from '../../../../assets/icon.png'
const About = () => {
    return (
        <View className="flex-1  bg-[--bg-color]">
            <VStack className="items-center justify-center w-full h-1/2 ">
                <Image
                    source={iconbg}
                    style={{
                        width: 100,
                        height: 100,
                        backgroundColor: '#ccc',
                        borderRadius: 10,
                    }}
                    contentFit="contain"
                />
                <Text className="text-[--color-text] mt-2 text-lg font-bold">My Stonks</Text>
                <Text className="text-[--color-text] text-lg">version 1.0.0</Text>
            </VStack>
        </View>
    )
}
export default About
