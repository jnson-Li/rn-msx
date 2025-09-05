import React, { useState, useEffect, use } from 'react'
import {
    Text,
    View,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
    FlatList,
} from 'react-native'
import { Button, ButtonText, ButtonSpinner, ButtonIcon, ButtonGroup } from '@/components/ui/button'
import { Input, InputField, HStack, VStack } from '@/components/ui'
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context'
import Icon from '@/components/Icon'
import { useSelector, useDispatch } from 'react-redux'
import { Image } from 'expo-image'
import { useNavigation } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import QRCode from 'react-native-qrcode-svg'

import { sendEmailCode, enable2FA, disable2FA, getUserProfile } from '@/api/auth'
const codeRegex = /^\d{6}$/

const Bind2FA = ({ route }) => {
    const { qr_code, secret } = route.params
    console.log('[ route.params ] >', route.params)
    useEffect(() => {
        // generateQRCode()
    }, [qr_code])

    return (
        <View className="flex-1 px-4">
            <VStack>
                <Text className="text-[--color-text-weak] text-2xl font-bold">第 1 步：</Text>
                <Text className="text-[--color-text] mt-4">复制16位密钥。或扫描下方二维码</Text>
                <Text className="text-[--color-text-weak] mt-4">16位密钥</Text>

                <HStack className="px-2 py-4 my-2  items-center justify-between bg-[--color-background-primary100]">
                    <Text className="text-[--color-text]">{secret}</Text>
                    <TouchableOpacity>
                        <Text className="text-[--color-text]">复制</Text>
                    </TouchableOpacity>
                </HStack>
                {qr_code != '' && (
                    <View className="p-2 bg-white rounded-md">
                        <QRCode
                            value={qr_code}
                            size={80}
                            style={{ height: '88px', width: '88px' }}
                            level="M"
                        />
                    </View>
                )}
            </VStack>
            <VStack className="mt-10">
                <Text className="text-[--color-text-weak] text-2xl font-bold">第 2 步：</Text>
                <Text className="text-[--color-text] mt-4">
                    打开谷歌验证器App，使用您刚刚复制的16位密钥添加新的身份验证器。
                </Text>
            </VStack>
            <VStack className="mt-10">
                <Text className="text-[--color-text-weak] text-2xl font-bold">第 3 步：</Text>
                <Text className="text-[--color-text] mt-4">
                    返回 Mystonks App，验证新的身份验证器。
                </Text>
            </VStack>
        </View>
    )
}

export default Bind2FA
