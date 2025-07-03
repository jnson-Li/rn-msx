import {
    Text,
    View,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    Dimensions,
} from 'react-native'
import { Image } from 'expo-image'
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { useEffect, useState, useRef } from 'react'
import { HStack, VStack } from '@/components/ui'
import { useSelector, useDispatch } from 'react-redux'
import Icon from '@/components/Icon'
import logo from '@/assets/images/other-logo.png'
import logoDark from '@/assets/images/other-logo-dark.png'
import SOL from '@/assets/images/chain-logo/SOL.png'
import ETH from '@/assets/images/chain-logo/ETH.png'
import USDT from '@/assets/images/chain-logo/USDT.png'

const CrossChainBridge = () => {
    const theme = useSelector((state) => state.user.theme)

    return (
        <View className="flex-1 bg-[--bg-color] px-4">
            <View className="flex-row items-center justify-between h-12 ">
                <Image
                    source={theme == 'light' ? logo : logoDark}
                    style={{
                        width: 190,
                        height: 48,
                    }}
                    contentFit="contain"
                />
                <TouchableOpacity onPress={() => navigation.push('HomeDrawer')}>
                    <Icon size={20} className=" text-[--color-text]" icon="&#xe625;" />
                </TouchableOpacity>
            </View>

            <VStack className="w-full ">
                <VStack className="h-32 px-4 mt-4 rounded-lg bg-[--color-background-primary50]">
                    <HStack className="relative items-center my-5">
                        <Text className="text-[--color-text-subtle] text-[14px]">从</Text>
                        <Image
                            source={SOL}
                            style={{
                                marginLeft: 5,
                                marginRight: 3,
                                width: 18,
                                height: 18,
                                borderRadius: 10,
                            }}
                            contentFit="contain"
                        />
                        <Text className="text-[--color-text-primary] text-[14px]">Solana</Text>
                    </HStack>
                    <HStack className="items-center justify-between w-full">
                        <HStack className="items-center">
                            <Image
                                source={USDT}
                                style={{
                                    marginLeft: 5,
                                    marginRight: 3,
                                    width: 32,
                                    height: 32,
                                    borderRadius: 20,
                                }}
                                contentFit="contain"
                            />
                            <Text className="text-[--color-text] text-[16px] font-semibold">
                                USDT
                            </Text>
                            <Icon size={22} className=" text-[--color-text]" icon="&#xe62a;" />
                        </HStack>
                        <Text className="text-[--color-text-weak] font-semibold text-[24px]">
                            0.0
                        </Text>
                    </HStack>
                </VStack>
                <VStack className="h-32 px-4 mt-4 rounded-lg bg-[--color-background-primary50]">
                    <HStack className="items-center my-5">
                        <Text className="text-[--color-text-subtle] text-[14px]">从</Text>
                        <Image
                            source={SOL}
                            style={{
                                marginLeft: 5,
                                marginRight: 3,
                                width: 18,
                                height: 18,
                                borderRadius: 10,
                            }}
                            contentFit="contain"
                        />
                        <Text className="text-[--color-text-primary] text-[14px]">Solana</Text>
                    </HStack>
                    <HStack className="items-center justify-between w-full">
                        <HStack className="items-center">
                            <Image
                                source={USDT}
                                style={{
                                    marginLeft: 5,
                                    marginRight: 3,
                                    width: 32,
                                    height: 32,
                                    borderRadius: 20,
                                }}
                                contentFit="contain"
                            />
                            <Text className="text-[--color-text] text-[16px] font-semibold">
                                USDT
                            </Text>
                            <Icon size={22} className=" text-[--color-text]" icon="&#xe62a;" />
                        </HStack>
                        <Text className="text-[--color-text-weak] font-semibold text-[24px]">
                            0.0
                        </Text>
                    </HStack>
                </VStack>
            </VStack>
        </View>
    )
}

export default CrossChainBridge
