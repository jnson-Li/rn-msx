import { View, Text, Image, Pressable, Modal } from 'react-native'
import { useState } from 'react'
import { useNavigation } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { HStack, VStack, Input, InputField, Button } from '@/components/ui';
import { useSelector } from 'react-redux'
import Icon from '@/components/Icon';


export default function ReceivePage() {
    const navigation = useNavigation()
    const theme = useSelector((state) => state.user.theme)
    const [tokendropdownOpen, setTokenDropdownOpen] = useState(false)
    const [chaindropdownOpen, setChainDropdownOpen] = useState(false)
    const [selectedToken, setSelectedToken] = useState('USDT')
    const [selectedChain, setSelectedChain] = useState('Ethereum')

    const tokenOptions = [
        {
            name: 'USDT',
            logo: require('@/assets/images/chain-logo/USDT.png'),
        },
        {
            name: 'USDC',
            logo: require('@/assets/images/chain-logo/USDC.png'),
        },
    ]
    const chainOptions = [
        {
            name: 'Ethereum',
            logo: require('@/assets/images/chain-logo/ETH.png'),
        },
        {
            name: 'Solana',
            logo: require('@/assets/images/chain-logo/SOL.png'),
        },
        {
            name: 'BSC Chain',
            logo: require('@/assets/images/chain-logo/BSC.png'),
        },
        {
            name: 'Base',
            logo: require('@/assets/images/chain-logo/Base.png'),
        },
        {
            name: 'Sonic',
            logo: require('@/assets/images/chain-logo/Sonic.png'),
        },
    ]

    return (
        <View className="flex-1 bg-[--color-background] px-4 py-6">
            {/* 下拉选择区域 */}
            <Text className="text-[--color-text] font-bold mb-3">选择币种</Text>
            <View className="relative mb-4">
                <Pressable
                    onPress={() => setTokenDropdownOpen(!tokendropdownOpen)}
                    className="bg-[--color-background-primary50] px-4 py-8 rounded"
                >
                    <View className="flex-row items-center justify-between">
                        <View className="flex-row items-center">
                            <Image
                                source={tokenOptions.find((t) => t.name === selectedToken)?.logo}
                                className="w-10 h-10"
                            />
                            <Text className="text-[--color-text] font-bold text-[20px] ml-4">{selectedToken}</Text>
                        </View>
                        <Ionicons name="chevron-down" size={24} color="gray" />
                    </View>
                </Pressable>
                {tokendropdownOpen && (
                    <View className="absolute top-full left-0 w-full bg-[--color-background-primary50] rounded mt-1 z-10">
                        {tokenOptions.map((token) => (
                            <Pressable
                                key={token.name}
                                onPress={() => {
                                    setSelectedToken(token.name)
                                    setTokenDropdownOpen(false)
                                }}
                                className="px-4 py-8"
                            >
                                <View className="flex-row items-center">
                                    <Image source={token.logo} className="w-10 h-10" />
                                    <Text className="text-[--color-text] text-[20px] font-bold ml-4">
                                        {token.name}
                                    </Text>
                                </View>
                            </Pressable>
                        ))}
                    </View>
                )}
            </View>

            <Text className="text-[--color-text] font-bold mb-3">选择网络</Text>
            <View className="relative mb-4">
                <Pressable
                    onPress={() => setChainDropdownOpen(!chaindropdownOpen)}
                    className="bg-[--color-background-primary50] px-4 py-8 rounded"
                >
                    <View className="flex-row items-center justify-between">
                        <View className="flex-row items-center">
                            <Image
                                source={chainOptions.find((t) => t.name === selectedChain)?.logo}
                                className="w-10 h-10"
                            />
                            <Text className="text-[--color-text] font-bold text-[20px] ml-4">{selectedChain}</Text>
                        </View>
                        <Ionicons name="chevron-down" size={24} color="gray" />
                    </View>
                </Pressable>
                {chaindropdownOpen && (
                    <View className="absolute top-full left-0 w-full bg-[--color-background-primary50] rounded mt-1 z-10">
                        {chainOptions.map((chain) => (
                            <Pressable
                                key={chain.name}
                                onPress={() => {
                                    setSelectedChain(chain.name)
                                    setChainDropdownOpen(false)
                                }}
                                className="px-4 py-8"
                            >
                                <View className="flex-row items-center">
                                    <Image source={chain.logo} className="w-10 h-10" />
                                    <Text className="text-[--color-text] text-[20px] font-bold ml-4">
                                        {chain.name}
                                    </Text>
                                </View>
                            </Pressable>
                        ))}
                    </View>
                )}
            </View>
            <Text className="text-[--color-text] font-bold mt-3">接收详情</Text>
            <View className="relative mb-4 mt-4 border border-[--color-background-w] rounded h-28 px-4 py-3">
                <HStack className="items-center flex-1">
                    <View className="w-24 h-24 rounded-md overflow-hidden">
                        <Image
                            source={require('@/assets/images/QRcode.png')}
                            className="w-full h-full"
                            resizeMode="contain"
                        />
                    </View>

                    {/* 右边文字区域 */}
                    <View className="flex-1 ml-4 h-24 justify-between">
                        <Text className="text-[--color-text-subtle] font-bold text-lg">接收地址</Text>
                        <View className="flex-row items-center justify-between">
                            <Text className="text-[--color-text] text-sm break-all flex-shrink">
                                CcSDDk9cfCbE7qmmpdtN4vfhqgWDvfhSUhyxF4enG6w
                            </Text>
                            <Icon size={18} className="text-[--color-text] ml-2" icon="&#xe624;" />
                        </View>
                    </View>
                </HStack>
            </View>
            <HStack className="items-center justify-between w-full mb-3">
                <Text className="text-[--color-text-subtle]">最小接收金额</Text>
                <Text className="text-[--color-text]">0.01 USDT</Text>

            </HStack>

        </View>
    )
}
