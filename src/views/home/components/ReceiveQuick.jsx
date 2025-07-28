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
import useCopyText from '@/hooks/useCopyText'
// import { PublicKey } from '@solana/web3.js'
// import {
//     getAssociatedTokenAddress,
//     createTransferInstruction,
//     getAccount,
//     createAssociatedTokenAccountInstruction,
//     transfer,
//     getOrCreateAssociatedTokenAccount,
//     createAssociatedTokenAccount,
// } from '@solana/spl-token'
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { useEffect, useState, useRef, useContext } from 'react'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import { useSelector, useDispatch } from 'react-redux'
import Icon from '@/components/Icon'
import { queryUsStocksList } from '@/api/us-trade'
import { useNavigation } from '@react-navigation/core'
import { AlertContext } from '@/layout/AlertContext'
import { getDepositAddress } from '@/api/us-trade.js'
import AsyncStorage from '@react-native-async-storage/async-storage'
const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window')
import { setTokenListStore, setStonk100ListStore } from '@/store/slices/homeslices'
import DropdownMenu from '@/components/DropdownMenu'

import Base from '@/assets/images/chain-logo/Base.png'
import USDT from '@/assets/images/chain-logo/USDT.png'
import USDC from '@/assets/images/chain-logo/USDC.png'

const coinList = [
    {
        label: USDT,
        key: 'USDT',
    },
    {
        label: USDC,
        key: 'USDC',
    },
]

export default function ReceiveQuick() {
    const dispatch = useDispatch()
    const { showAlert } = useContext(AlertContext)
    const { copyToClipboard, isCopied, closeAlert } = useCopyText()

    const { t, i18n } = useTranslation()
    const insets = useSafeAreaInsets()
    const navigation = useNavigation()
    const theme = useSelector((state) => state.user.theme)

    const [stonksListLoading, setTonksListLoading] = useState(false)
    const [tokenListLoading, setTokenListLoading] = useState(false)
    const [currentCoinList, setCurrentCoinList] = useState(coinList[0])
    const [addressConfigInfo, setAddressConfigInfo] = useState({ evm_address: '', sol_address: '' })
    const [sendModule, setSendModule] = useState(false)
    const [amount, setAmount] = useState('')
    console.log('lllllll', Buffer.from('hello').toString('base64')) // 应输出 "aGVsbG8="
    const sendTransactionSOL = async () => {
        // addressConfigInfo.evm_address
        let mint
        if (payInfo.symbol == 'USDT') {
            mint = new PublicKey('Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB')
        } else {
            mint = new PublicKey('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v')
        }
        // if (okxWalletAddress && !walletProvider?.publicKey) {
        //     await walletProvider.connect() // 主动触发 connect
        // }
        // const publicKeyWalletAddress = new PublicKey(walletAddress)
        const platformAddr = new PublicKey(addressConfigInfo.sol_address)
        const fromTokenAccount = await getAssociatedTokenAddress(mint, publicKeyWalletAddress, true)
        // 1. 获取接收者的 ATA 地址
        const recipientATA = await getAssociatedTokenAddress(mint, platformAddr, true)
        // 2. 检查 ATA 是否存在
        let ataExists = true
        try {
            await getAccount(connection, recipientATA)
        } catch (e) {
            ataExists = false
        }
        let createATAIx = null
        // 3. 如果不存在，则创建 ATA
        if (!ataExists) {
            createATAIx = createAssociatedTokenAccountInstruction(
                publicKeyWalletAddress, // 资金提供者
                recipientATA, // 创建的 ATA 地址
                platformAddr, // 接收者
                mint, // mint 地址
            )
        }

        const toTokenAccount = await getAssociatedTokenAddress(mint, platformAddr, true)
        const ix = createTransferInstruction(
            fromTokenAccount,
            toTokenAccount,
            publicKeyWalletAddress,
            Number(amount) * 10 ** 6, // 转账金额，假设amount是用户输入的USDT数量
        )
        let tx
        if (createATAIx) {
            tx = new Transaction().add(createATAIx).add(ix)
        } else {
            tx = new Transaction().add(ix)
        }

        tx.feePayer = publicKeyWalletAddress
        tx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash

        const signed = await walletProvider.signTransaction(tx)
        const signature = await connection.sendRawTransaction(signed.serialize())
        console.log(signature, 'signature')
        setOpenReceive(false)
        message.success(t('wallet_swap_toast_swap_submitted'))
    }
    const handlePay = () => {
        if (amount == '') {
            showAlert(t('stonks_please_enter_amount_send'), { type: 'error' })
            return
        }
        if (amount < 0.01) {
            showAlert(t('stonks_receive_min_amount'), { type: 'error' })
            return
        }
        if (selelctWork === 'Solana') {
            sendTransactionSOL()
        } else {
            sendTransactionEVM()
        }
    }

    const handleSendIptValue = (value) => {
        const reg = /^\d+(\.\d{0,9})?$/
        if (value === '' || reg.test(value)) {
            setAmount(value)
        }
    }

    return (
        <View className="flex-1 px-4">
            <Text className=" text-[--color-text] mb-4">支持网络</Text>
            <HStack className="items-center w-full h-14 px-4 rounded bg-[--color-background-primary100] gap-2">
                <Image
                    source={Base}
                    style={{
                        width: 24,
                        height: 24,
                        borderRadius: 16,
                    }}
                    contentFit="contain"
                />
                <Text className="text-[--color-text] text-[14px] font-[500]">Base</Text>
            </HStack>

            <Text className=" text-[--color-text] mt-6 mb-4">接收详情</Text>
            <DropdownMenu
                trigger={({ ...props }) => (
                    <TouchableOpacity {...props}>
                        <View className="flex-row items-center w-full h-14 px-4 rounded bg-[--color-background-primary100]">
                            <Input
                                className=" flex-1 h-16 border-0 bg-[transparent] "
                                variant="outline"
                                size="md"
                                isDisabled={false}
                                isInvalid={false}
                                isReadOnly={false}
                            >
                                <InputField
                                    className="text-[--color-text] px-0 text-[24px] font-[600]"
                                    placeholderTextColor="#afafaf"
                                    placeholder="0"
                                    keyboardType="numeric"
                                    value={amount}
                                    onChangeText={(text) => handleSendIptValue(text)}
                                />
                            </Input>
                            <HStack className="items-center gap-2">
                                <Image
                                    source={currentCoinList.label}
                                    style={{
                                        width: 24,
                                        height: 24,
                                        borderRadius: 16,
                                    }}
                                    contentFit="contain"
                                />
                                <Text className="text-[--color-text] text-[14px] font-[500]">
                                    {currentCoinList.key}
                                </Text>

                                <Icon
                                    size={18}
                                    className=" text-[--color-text-weak]"
                                    icon="&#xe62a;"
                                />
                            </HStack>
                        </View>
                    </TouchableOpacity>
                )}
                placement="bottom"
                className={`bg-[--bg-color]`}
                options={coinList}
                imageSize={24}
                itemElement="chainDefault"
                style={{ width: SCREEN_WIDTH - 32 }}
                defaultSelectedKey={currentCoinList.key}
                onSelect={(key, opction) => {
                    setCurrentCoinList(opction)
                    // console.log('选中:', key, opction)
                }}
            />

            <TouchableOpacity
                className="w-full h-14 rounded-full mt-8 px-4 bg-[--color-text] items-center justify-center"
                // onPress={() => handlePay()}
            >
                <Text className="text-[--color-text-high] text-lg">{`${t('swaptrade_orders_label_sell')}`}</Text>
            </TouchableOpacity>
        </View>
    )
}
