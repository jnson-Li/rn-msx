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
// import SearchCoinList from '@/components/SearchCoinList'
import { useLocalAuth } from '@/hooks/useLocalAuth'

const CrossChainBridge = () => {
    const theme = useSelector((state) => state.user.theme)
    const { authentication } = useLocalAuth()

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
                <TouchableOpacity onPress={() => console.log('[ 111] >', 111)}>
                    <Icon size={24} className=" text-[--color-text]" icon="&#xe62c;" />
                </TouchableOpacity>
            </View>

            <VStack className="w-full ">
                <VStack className="h-32 px-4 mt-4 rounded-lg bg-[--color-background-primary50]">
                    <HStack className="items-center justify-between w-full">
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
                        <HStack className="items-center gap-1">
                            <Icon
                                size={16}
                                className=" text-[--color-text-subtle]"
                                icon="&#xe610;"
                            />
                            <Text className="text-[--color-text-subtle] text-[14px]">1,268.88</Text>
                            <Text className="text-[--sys-tertiary-tertiary-500] text-[14px]">
                                最大
                            </Text>
                        </HStack>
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
                            1,268.88
                        </Text>
                    </HStack>
                    <HStack className="items-center justify-end">
                        <Text className="text-[--color-text-subtle]  text-[12px]">$1268.02</Text>
                    </HStack>
                    <TouchableOpacity
                        style={{
                            transform: [{ translateX: -9 }, { translateY: -9 }],
                            position: 'absolute',
                            bottom: -30,
                            left: '50%',
                            zIndex: 2,
                        }}
                        className="w-9 h-9 bg-[--bg-color] rounded-full items-center justify-center"
                        onPress={() => console.log('[ 111] >', 222)}
                    >
                        <Icon size={18} className=" text-[--color-text]" icon="&#xe656;" />
                    </TouchableOpacity>
                </VStack>
                <VStack className=" px-4 mt-4 rounded-lg bg-[--color-background-primary50]">
                    <HStack className="items-center justify-between w-full">
                        <HStack className="relative items-center my-5">
                            <Text className="text-[--color-text-subtle] text-[14px]">到</Text>
                            <Image
                                source={ETH}
                                style={{
                                    marginLeft: 5,
                                    marginRight: 3,
                                    width: 18,
                                    height: 18,
                                    borderRadius: 10,
                                }}
                                contentFit="contain"
                            />
                            <Text className="text-[--color-text-primary] text-[14px]">
                                Ethereum
                            </Text>
                        </HStack>
                        <HStack className="items-center gap-1">
                            <Icon
                                size={16}
                                className=" text-[--color-text-subtle]"
                                icon="&#xe610;"
                            />
                            <Text className="text-[--color-text-subtle] text-[14px]">1,268.88</Text>
                            <Text className="text-[--sys-tertiary-tertiary-500] text-[14px]">
                                最大
                            </Text>
                        </HStack>
                    </HStack>

                    <HStack className="items-center justify-between w-full">
                        <HStack className="items-center">
                            <Image
                                source={ETH}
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
                                ETH
                            </Text>
                            <Icon size={22} className=" text-[--color-text]" icon="&#xe62a;" />
                        </HStack>
                        <Text className="text-[--color-text-weak] font-semibold text-[24px]">
                            1,268.88
                        </Text>
                    </HStack>
                    <HStack className="items-center justify-end">
                        <Text className="text-[--color-text-subtle]  text-[12px]">$1268.02</Text>
                    </HStack>
                    <HStack className="items-center w-full py-2 px-3 mb-4 mt-10 rounded-lg justify-between bg-[--color-background-primary100] ">
                        <Text className="text-[--color-text] text-[14px]">
                            钱包02-(0x372h3283d....cd3a)
                        </Text>
                        <TouchableOpacity onPress={() => console.log('[ 111] >', 222)}>
                            <Icon size={20} className=" text-[--color-text]" icon="&#xe62c;" />
                        </TouchableOpacity>
                    </HStack>
                </VStack>
            </VStack>
            <TouchableOpacity
                className="w-full h-14 rounded-full my-4 px-4 bg-[--color-text] items-center justify-center"
                onPress={() => {
                    authentication()
                }}
            >
                <Text className="text-[--color-text-high] text-lg">连接钱包</Text>
            </TouchableOpacity>
            <VStack className="w-full rounded-2xl border-[--color-border-line] border p-4">
                <HStack className="items-center justify-between w-full mb-4">
                    <Text className="text-[--color-text-subtle] text-[12px] text-lg">跨链路径</Text>
                    <HStack className="items-center gap-2">
                        <Image
                            source={USDT}
                            style={{
                                marginLeft: 5,
                                marginRight: 3,
                                width: 16,
                                height: 16,
                                borderRadius: 8,
                            }}
                            contentFit="contain"
                        />
                        <Text className="text-[--color-text] text-[12px]">WORMHOLE</Text>
                        <View className="items-center justify-center w-10 h-6 bg-[#4a99e9] rounded-md">
                            <Text className="text-[--color-text-white] text-[12px]">最优</Text>
                        </View>
                        <Icon size={20} className=" text-[--color-text]" icon="&#xe657;" />
                    </HStack>
                </HStack>
                <HStack className="items-center justify-between w-full mb-4">
                    <Text className="text-[--color-text-subtle] text-[12px] text-lg">参考汇率</Text>
                    <HStack className="items-center gap-2">
                        <Text className="text-[--color-text] text-[12px]">
                            1 USDT ≈ 10.412196 ETH
                        </Text>

                        <Icon size={18} className=" text-[--color-text]" icon="&#xe605;" />
                    </HStack>
                </HStack>
                <HStack className="items-center justify-between w-full mb-4">
                    <Text className="text-[--color-text-subtle] text-[12px] text-lg">
                        预估网络费用
                    </Text>
                    <HStack className="items-center gap-2">
                        <Text className="text-[--color-text] text-[12px]">$0.00083</Text>
                    </HStack>
                </HStack>
                <HStack className="items-center justify-between w-full mb-4">
                    <Text className="text-[--color-text-subtle] text-[12px] text-lg">预估耗时</Text>
                    <HStack className="items-center gap-2">
                        <Text className="text-[--color-text] text-[12px]">6m30秒</Text>
                    </HStack>
                </HStack>
                <HStack className="items-center justify-between w-full mb-4">
                    <HStack className="items-center gap-2">
                        <Text className="text-[--color-text-subtle] text-[12px] text-lg">滑点</Text>
                        <Icon size={18} className=" text-[--color-text-subtle]" icon="&#xe627;" />
                    </HStack>
                    <HStack className="items-center gap-2">
                        <Text className="text-[--color-text] text-[12px]">0.5%</Text>

                        <Icon size={18} className=" text-[--color-text]" icon="&#xe657;" />
                    </HStack>
                </HStack>
                <HStack className="items-center justify-between w-full">
                    <Text className="text-[--color-text-subtle] text-[12px] text-lg">
                        最小获得数量
                    </Text>
                    <HStack className="items-center gap-2">
                        <Text className="text-[--color-text] text-[12px]">0.0012 ETH</Text>
                    </HStack>
                </HStack>
            </VStack>
            {/* <SearchCoinList /> */}
        </View>
    )
}

export default CrossChainBridge
