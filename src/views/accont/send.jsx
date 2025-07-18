import { View, Text, Image, Pressable, TextInput, Modal } from 'react-native'
import { useState } from 'react'
import { useNavigation } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { HStack, VStack, Input, InputField, Button } from '@/components/ui';
import { useSelector } from 'react-redux'
import Icon from '@/components/Icon';
import { t } from 'i18next';



export default function SendPage() {
    const navigation = useNavigation()
    const theme = useSelector((state) => state.user.theme)
    const [tokendropdownOpen, setTokenDropdownOpen] = useState(false)
    const [chaindropdownOpen, setChainDropdownOpen] = useState(false)
    const [selectedToken, setSelectedToken] = useState('USDT')
    const [selectedChain, setSelectedChain] = useState('Ethereum')
    const [walletAddress, setWalletAddress] = useState('')
    const [amount, setAmount] = useState('');
    const [maxAmount, setMaxAmount] = useState('');
    const walletBalance = {
        USDT: '123.45',
        USDC: '0.321',
    };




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
    ]

    return (


        <View className="flex-1 bg-[--color-background] px-4 py-6">
            <Text className="text-[--color-text] font-bold mb-3">{t('receive_network')}</Text>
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
            <View className="bg-[--color-background-primary50] px-4 py-3 rounded">
                <Input
                    variant="outline"
                    className="w-full border-0 px-0 py-0 h-[32px]"
                >
                    <InputField
                        placeholder={t('send_address')}
                        value={walletAddress}
                        onChangeText={setWalletAddress}
                        autoCapitalize="none"
                        placeholderTextColor="#afafaf"
                        keyboardType="default"
                        className="text-[14px] leading-[18px] text-[--color-text]"
                    />
                </Input>
            </View>

            <View className="relative mt-10 mb-4">
                <Pressable
                    onPress={() => setTokenDropdownOpen(!tokendropdownOpen)}
                    className="bg-[--color-background-primary50] px-4 py-12 rounded"
                >
                    <View className="flex-row items-center justify-between">
                        <View className="flex-row items-center flex-1">
                            <TextInput
                                placeholder="0"
                                keyboardType="numeric"
                                value={amount}
                                onChangeText={(text) => setAmount(text)}
                                placeholderTextColor="#afafaf"
                                className="text-[--color-text] text-[20px] flex-1 mr-2"
                            />
                        </View>
                        <View className="flex-row items-center space-x-1 mr-2">
                            <Image
                                source={tokenOptions.find((t) => t.name === selectedToken)?.logo}
                                className="w-6 h-6"
                            />
                            <Text className="text-[--color-text] ml-2 font-bold text-[18px]">
                                {selectedToken}
                            </Text>
                            <Ionicons name="chevron-down" size={14} color="gray" className="ml-2" />
                        </View>
                    </View>
                    <View className="flex-row justify-between items-center mt-2 ml-1">
                        <Text className="text-[--color-text] text-[14px]">
                            $ {amount || '0'}
                        </Text>
                        <View className="flex-row items-center space-x-1">
                            <Ionicons name="wallet-outline" size={14} color="gray" />
                            <Text className="text-[--color-text] ml-1 text-[14px]">
                                {walletBalance?.[selectedToken] || '0'}
                            </Text>
                            <Pressable
                                onPress={() => {
                                    const balance = walletBalance?.[selectedToken];
                                    if (balance) setAmount(balance);
                                }}
                                className="ml-2 px-2 py-1 bg-[--color-background-secondary] rounded"
                            >
                                <Text style={{ color: '#8a91ff' }} className="text-[12px] font-bold" >MAX</Text>
                            </Pressable>
                        </View>
                    </View>
                </Pressable>

                {/* Token 下拉选择 */}
                {tokendropdownOpen && (
                    <View className="absolute top-full left-0 w-full bg-[--color-background-primary50] rounded mt-1 z-10">
                        {tokenOptions.map((token) => (
                            <Pressable
                                key={token.name}
                                onPress={() => {
                                    setSelectedToken(token.name)
                                    setTokenDropdownOpen(false)
                                }}
                                className="px-4 py-3"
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
            <HStack className="items-center justify-between w-full mb-3">
                <HStack className="items-center space-x-1">
                    <Text className="text-[--color-text-subtle] text-[12px]">
                        {t('send_estimate')}
                    </Text>
                    <Text className="text-[--color-text] text-[12px] ml-1">0.01 USDT</Text>
                </HStack>
                <HStack className="items-center space-x-1">
                    <Text className="text-[--color-text-subtle] text-[12px]">
                        {t('send_networkfee')}
                    </Text>
                    <Text className="text-[--color-text] text-[12px] ml-1">0.5 USDT</Text>
                </HStack>
            </HStack>
        </View>
    )
}
