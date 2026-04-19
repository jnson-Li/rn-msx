import { View, Image, Pressable } from 'react-native'
import AppText from '@/components/AppText'
import { useState } from 'react'
import { Ionicons } from '@expo/vector-icons'
import { HStack } from '@/components/ui'
import Icon from '@/components/Icon'
import { t } from 'i18next'
import { proportStyles } from '@/styles/proportStyles'

export default function ReceivePage() {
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
    ]

    return (
        <View
            className="flex-1 bg-[--color-background]"
            style={[proportStyles.ph20, proportStyles.pv24]}
        >
            {/* 下拉选择区域 */}
            <AppText
                fontFamily="medium"
                className="text-[--color-text] font-bold"
                style={[proportStyles.mb12, proportStyles.fs16]}
            >
                {t('receive_coin')}
            </AppText>
            <View className="relative" style={proportStyles.mb16}>
                <Pressable
                    onPress={() => setTokenDropdownOpen(!tokendropdownOpen)}
                    className="bg-[--color-background-primary50]"
                    style={[proportStyles.ph16, proportStyles.pv32, proportStyles.br4]}
                >
                    <View className="flex-row items-center justify-between">
                        <View className="flex-row items-center">
                            <Image
                                source={tokenOptions.find((t) => t.name === selectedToken)?.logo}
                                style={styles.tokenIcon}
                            />
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-bold"
                                style={styles.primarySelectText}
                            >
                                {selectedToken}
                            </AppText>
                        </View>
                        <Ionicons name="chevron-down" size={proportStyles.w24.width} color="gray" />
                    </View>
                </Pressable>
                {tokendropdownOpen && (
                    <View
                        className="absolute top-full left-0 w-full bg-[--color-background-primary50] z-10"
                        style={[proportStyles.br4, proportStyles.mt4]}
                    >
                        {tokenOptions.map((token) => (
                            <Pressable
                                key={token.name}
                                onPress={() => {
                                    setSelectedToken(token.name)
                                    setTokenDropdownOpen(false)
                                }}
                                style={[proportStyles.ph16, proportStyles.pv32]}
                            >
                                <View className="flex-row items-center">
                                    <Image source={token.logo} style={styles.tokenIcon} />
                                    <AppText
                                        fontFamily="medium"
                                        className="text-[--color-text] font-bold"
                                        style={styles.primarySelectText}
                                    >
                                        {token.name}
                                    </AppText>
                                </View>
                            </Pressable>
                        ))}
                    </View>
                )}
            </View>

            <AppText
                fontFamily="medium"
                className="text-[--color-text] font-bold"
                style={[proportStyles.mb12, proportStyles.fs16]}
            >
                {t('receive_network')}
            </AppText>
            <View className="relative" style={proportStyles.mb16}>
                <Pressable
                    onPress={() => setChainDropdownOpen(!chaindropdownOpen)}
                    className="bg-[--color-background-primary50]"
                    style={[proportStyles.ph16, proportStyles.pv32, proportStyles.br4]}
                >
                    <View className="flex-row items-center justify-between">
                        <View className="flex-row items-center">
                            <Image
                                source={chainOptions.find((t) => t.name === selectedChain)?.logo}
                                style={styles.tokenIcon}
                            />
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-bold"
                                style={styles.primarySelectText}
                            >
                                {selectedChain}
                            </AppText>
                        </View>
                        <Ionicons name="chevron-down" size={proportStyles.w24.width} color="gray" />
                    </View>
                </Pressable>
                {chaindropdownOpen && (
                    <View
                        className="absolute top-full left-0 w-full bg-[--color-background-primary50] z-10"
                        style={[proportStyles.br4, proportStyles.mt4]}
                    >
                        {chainOptions.map((chain) => (
                            <Pressable
                                key={chain.name}
                                onPress={() => {
                                    setSelectedChain(chain.name)
                                    setChainDropdownOpen(false)
                                }}
                                style={[proportStyles.ph16, proportStyles.pv32]}
                            >
                                <View className="flex-row items-center">
                                    <Image source={chain.logo} style={styles.tokenIcon} />
                                    <AppText
                                        fontFamily="medium"
                                        className="text-[--color-text] font-bold"
                                        style={styles.primarySelectText}
                                    >
                                        {chain.name}
                                    </AppText>
                                </View>
                            </Pressable>
                        ))}
                    </View>
                )}
            </View>
            <AppText
                fontFamily="medium"
                className="text-[--color-text] font-bold"
                style={[proportStyles.mt12, proportStyles.fs16]}
            >
                {t('receive_detail')}
            </AppText>
            <View
                className="relative border border-[--color-background-w]"
                style={[
                    proportStyles.mb16,
                    proportStyles.mt16,
                    proportStyles.br4,
                    proportStyles.h112,
                    proportStyles.ph16,
                    proportStyles.pv12,
                ]}
            >
                <HStack className="items-center flex-1">
                    <View
                        style={[proportStyles.w96, proportStyles.h96, proportStyles.br6]}
                        className="overflow-hidden"
                    >
                        <Image
                            source={require('@/assets/images/QRcode.png')}
                            className="w-full h-full"
                            resizeMode="contain"
                        />
                    </View>

                    {/* 右边文字区域 */}
                    <View
                        className="flex-1 justify-between"
                        style={[proportStyles.ml16, proportStyles.h96]}
                    >
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-subtle] font-bold"
                            style={proportStyles.fs18}
                        >
                            {t('receive_address')}
                        </AppText>
                        <View className="flex-row items-center justify-between">
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] break-all flex-shrink"
                                style={proportStyles.fs14}
                                useFontForAllLanguages
                            >
                                CcSDDk9cfCbE7qmmpdtN4vfhqgWDvfhSUhyxF4enG6w
                            </AppText>
                            <Icon
                                size={proportStyles.w18.width}
                                className="text-[--color-text]"
                                style={proportStyles.ml8}
                                icon="&#xe624;"
                            />
                        </View>
                    </View>
                </HStack>
            </View>
            <HStack className="items-center justify-between w-full" style={proportStyles.mb12}>
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text-subtle]"
                    style={proportStyles.fs14}
                >
                    {t('receive_minimum')}
                </AppText>
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text]"
                    style={proportStyles.fs14}
                    useFontForAllLanguages
                >
                    0.01 USDT
                </AppText>
            </HStack>
        </View>
    )
}

const styles = {
    tokenIcon: {
        ...proportStyles.w40,
        ...proportStyles.h40,
    },
    primarySelectText: {
        ...proportStyles.fs20,
        ...proportStyles.lh24,
        ...proportStyles.ml16,
    },
}
