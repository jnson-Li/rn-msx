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

import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { useEffect, useState, useRef, useContext } from 'react'
import { HStack, VStack } from '@/components/ui'
import { useSelector, useDispatch } from 'react-redux'
import Icon from '@/components/Icon'
import { queryUsStocksList } from '@/api/us-trade'
import { useNavigation } from '@react-navigation/core'
import { AlertContext } from '@/layout/AlertContext'
import { getDepositAddress } from '@/api/us-trade.js'
import { Spinner } from '@/components/ui/spinner'
import AsyncStorage from '@react-native-async-storage/async-storage'
const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window')
import { setTokenListStore, setStonk100ListStore } from '@/store/slices/homeslices'
import QRCode from 'react-native-qrcode-svg'
import DropdownMenu from '@/components/DropdownMenu'
import SOL from '@/assets/images/chain-logo/SOL.png'
import ETH from '@/assets/images/chain-logo/ETH.png'
import BSC from '@/assets/images/chain-logo/BSC.png'
import Base from '@/assets/images/chain-logo/Base.png'
import TRON from '@/assets/images/chain-logo/TRON.png'
import USDT from '@/assets/images/chain-logo/USDT.png'
import USDC from '@/assets/images/chain-logo/USDC.png'
import USD1 from '@/assets/images/chain-logo/USD1.png'
import myStonks from '@/assets/images/chain-logo/iconbg.png'
const coinList = [
    {
        label: USDT,
        key: 'USDT',
    },
    {
        label: USDC,
        key: 'USDC',
    },
    {
        label: myStonks,
        key: 'Stonks100',
    },
]
const chainList = [
    {
        label: SOL,
        key: 'SOL',
        ChainId: '501',
    },
    {
        label: BSC,
        key: 'BSC',
        ChainId: '56',
    },
    {
        label: ETH,
        key: 'ETH',
        ChainId: '1',
    },
    {
        label: Base,
        key: 'Base',
        ChainId: '8453',
    },
    {
        label: TRON,
        key: 'TRON',
        ChainId: '195',
    },
]
export default function ReceiveCommon() {
    const dispatch = useDispatch()
    const { showAlert } = useContext(AlertContext)
    const { copyToClipboard, isCopied, closeAlert } = useCopyText()

    const { t, i18n } = useTranslation()
    const insets = useSafeAreaInsets()
    const navigation = useNavigation()
    const theme = useSelector((state) => state.user.theme)
    const [isVisibleChainSelector, setIsVisibleChainSelector] = useState(false)
    const [isVisibleTimeSelector, setIsVisibleTimeSelector] = useState(false)
    const [tokenList, setTokenList] = useState([])
    const [stonksList, setStonksList] = useState([])
    const [stonksListLoading, setTonksListLoading] = useState(false)
    const [tokenListLoading, setTokenListLoading] = useState(false)
    const [copiedText, setCopiedText] = useState('STONKS100')
    const [currentCoinList, setCurrentCoinList] = useState(coinList[0])
    const [currentChain, setCurrentChain] = useState(chainList[0])
    const [addressConfigInfo, setAddressConfigInfo] = useState({ evm_address: '', sol_address: '' })
    const [sendModule, setSendModule] = useState(false)

    useEffect(() => {
        getAddress()
    }, [sendModule])
    const getAddress = async () => {
        try {
            const res = await getDepositAddress()
            if (res.extra.code == 0) {
                setAddressConfigInfo({
                    evm_address: res.data.evm_address,
                    sol_address: res.data.sol_address,
                })
            } else {
                showAlert(res.extra.msg, error)
            }
        } catch (error) {
            // message.error('获取地址失败，请稍后重试')
        }
    }

    return (
        <View className="flex-1 px-4">
            <HStack className="items-center justify-between w-full mb-3">
                <Text className=" text-[--color-text]">
                    {t('swaptrade_modal_select_crypto_title')}
                </Text>
                <Icon size={20} className="text-[--color-text]" icon="&#xe668;" />
            </HStack>
            <DropdownMenu
                trigger={({ ...props }) => (
                    <TouchableOpacity {...props}>
                        <View className="flex-row items-center justify-between w-full h-14 px-4 rounded bg-[--color-background-primary100]">
                            <HStack className="items-center justify-center gap-2">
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
                            </HStack>
                            <Icon className=" text-[--color-text-weak]" size={14} icon="&#xe640;" />
                        </View>
                    </TouchableOpacity>
                )}
                placement="bottom"
                className={`bg-[--bg-color]`}
                options={coinList}
                imageSize={24}
                isChain={true}
                style={{ width: SCREEN_WIDTH - 32 }}
                defaultSelectedKey="nowPrice"
                onSelect={(key, opction) => {
                    setCurrentCoinList(opction)
                    // console.log('选中:', key, opction)
                }}
            />
            <HStack className="items-center justify-between w-full mt-6 mb-4">
                <Text className=" text-[--color-text]">
                    {t('commonall_title_placeholder_select_network')}
                </Text>
            </HStack>
            <DropdownMenu
                trigger={({ ...props }) => (
                    <TouchableOpacity {...props}>
                        <View className="flex-row items-center justify-between w-full h-14 px-4 rounded bg-[--color-background-primary100]">
                            <HStack className="items-center justify-center gap-2">
                                <Image
                                    source={currentChain.label}
                                    style={{
                                        width: 24,
                                        height: 24,
                                        borderRadius: 16,
                                    }}
                                    contentFit="contain"
                                />
                                <Text className="text-[--color-text] text-[14px] font-[500]">
                                    {currentChain.key}
                                </Text>
                            </HStack>
                            <Icon className=" text-[--color-text-weak]" size={14} icon="&#xe640;" />
                        </View>
                    </TouchableOpacity>
                )}
                placement="bottom"
                className={`bg-[--bg-color]`}
                options={chainList}
                imageSize={24}
                isChain={true}
                style={{ width: SCREEN_WIDTH - 32 }}
                defaultSelectedKey="nowPrice"
                onSelect={(key, opction) => {
                    setCurrentChain(opction)
                    // console.log('选中:', key, opction)
                }}
            />
            <Text className="flex-row w-full py-4">{t('stonks_receiving_details')}</Text>
            <HStack className="border-2 border-[--color-text] rounded-xl p-2 border-solid items-center justify-between">
                <View className="w-[96px] h-[96px] rounded-[4px] flex justify-center items-center bg-white border border-[--color-background-primary100] mr-4 relative">
                    {addressConfigInfo.evm_address || addressConfigInfo.sol_address ? (
                        <>
                            <QRCode
                                value={
                                    currentChain.key === 'Solana'
                                        ? addressConfigInfo.sol_address
                                        : addressConfigInfo.evm_address
                                }
                                size={88}
                                style={{ height: '88px', width: '88px' }}
                                level="M"
                            />
                            <View className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[24px] h-[24px] bg-white rounded-full flex items-center justify-center shadow-sm">
                                {currentCoinList.key == 'Stonks100' ? (
                                    <View className="w-[18px] h-[18px] bg-[--color-icon] rounded-full flex items-center justify-center">
                                        <Icon
                                            className=" text-[--color-text-weak]"
                                            size={14}
                                            icon="&#xe640;"
                                        />
                                    </View>
                                ) : (
                                    <Image
                                        source={
                                            currentCoinList.key === 'USDT'
                                                ? USDT
                                                : currentCoinList.key === 'USDC'
                                                  ? USDC
                                                  : USD1
                                        }
                                        style={{
                                            width: 24,
                                            height: 24,
                                            borderRadius: 16,
                                        }}
                                        contentFit="contain"
                                    />
                                )}
                            </View>
                        </>
                    ) : (
                        <Spinner size="small" color={'#afafaf'} />
                    )}
                </View>
                <View className="flex flex-col justify-center flex-1">
                    <Text className="text-[--color-text-subtle] mb-2">{`${t(
                        'swaptrade_extension_wallet_address_receive_address',
                    )}`}</Text>
                    <View className="flex-row items-center justify-between ">
                        <Text className="flex-1 mr-2 break-all">
                            {currentChain.key === 'Solana'
                                ? addressConfigInfo.sol_address
                                : addressConfigInfo.evm_address}
                        </Text>
                        <TouchableOpacity
                            className="h-[32px] w-[32px] items-center justify-center"
                            onPress={() =>
                                copyToClipboard(
                                    currentChain.key === 'Solana'
                                        ? addressConfigInfo.sol_address
                                        : addressConfigInfo.evm_address,
                                )
                            }
                        >
                            <Icon
                                size={22}
                                icon="&#xe624;"
                                className="text-[--color-text-subtle]"
                            />
                        </TouchableOpacity>
                    </View>
                </View>
            </HStack>
            <HStack className="justify-between items-start mt-4 text-[12px]">
                <Text className="text-[--color-text-weak]">{`${t(
                    'stonks_minimum_receiving_amount',
                )}`}</Text>
                <Text className="font-[500]">0.01 USDT</Text>
            </HStack>
        </View>
    )
}
