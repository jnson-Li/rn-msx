import React, { useState, useEffect } from 'react'
import { View, Text, TouchableOpacity, Image } from 'react-native'

import { Input, InputField, HStack, VStack } from '@/components/ui'
import AlignAndroidText from '@/components/AlignAndroidText'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'

const Advertisement = ({ navigation }) => {
    const { t } = useTranslation()
    const { isLoggedIn } = useSelector((state) => state.user)

    console.log('[ isLoggedIn广告 ] >', isLoggedIn)
    const handleSkip = async () => {
        if (isLoggedIn) {
            navigation.reset({
                index: 0,
                routes: [{ name: 'BottomTabs' }],
            })
        } else {
            navigation.reset({
                index: 0,
                routes: [{ name: 'Login' }],
            })
        }
    }

    return (
        <View className="flex-1 pt-20 px-4 bg-[#000000]">
            <HStack className="justify-end w-full">
                <TouchableOpacity
                    onPress={handleSkip}
                    hitSlop={10}
                    className="items-center justify-center rounded-full "
                    style={{
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        backgroundColor: 'rgba(255, 255, 255, 0.12)',
                    }}
                >
                    <AlignAndroidText className="text-[--color-text-weak] text-[12px]">
                        {t('skip')}
                    </AlignAndroidText>
                </TouchableOpacity>
            </HStack>
            <View style={{ paddingTop: 30 }}>
                <Text className="text-[#BCFF2F] text-[32px] font-[600]">
                    {t('point_based_title1')}
                    <Text className="text-[#FFF] text-[32px] font-[600]">
                        {' '}
                        {t('point_based_title2')}
                    </Text>
                </Text>
                <Text className="text-[--color-text-weak] text-[14px] font-[400] leading-[20px] mt-[16px]">
                    {t('point_based_tip1')}
                </Text>
                <Text className="text-[--color-text-weak] text-[14px] font-[400] leading-[20px]">
                    {t('point_based_tip2')}
                </Text>
            </View>
            <View className="items-center" style={{ paddingVertical: 90 }}>
                <Image
                    source={require('@/assets/images/guide/guide_5.png')}
                    className="w-80 h-80"
                    resizeMode="contain"
                />
            </View>
            <HStack
                className="items-center justify-center w-full"
                style={{
                    position: 'absolute',
                    bottom: 80,
                    paddingHorizontal: 40,
                    left: 14,
                }}
            >
                <Text
                    style={{
                        fontSize: 14,
                        textAlign: 'center',
                        color: 'rgba(255, 255, 255, 0.30)',
                    }}
                >
                    {t('point_based_advertising')}
                </Text>
            </HStack>
        </View>
    )
}
export default Advertisement
