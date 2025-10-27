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
import { useTranslation } from 'react-i18next'
import { useEffect, useState, useRef, useContext } from 'react'
import { HStack, VStack } from '@/components/ui'
import { useSelector, useDispatch } from 'react-redux'
import Icon from '@/components/Icon'
import { AlertContext } from '@/layout/AlertContext'
import { getDepositAddress } from '@/api/us-trade.js'
import { Spinner } from '@/components/ui/spinner'
import QRCode from 'react-native-qrcode-svg'
import SOL from '@/assets/images/chain-logo/SOL.png'
import ETH from '@/assets/images/chain-logo/ETH.png'
import BSC from '@/assets/images/chain-logo/BSC.png'
import Base from '@/assets/images/chain-logo/Base.png'
import TRON from '@/assets/images/chain-logo/TRON.png'
import USDT from '@/assets/images/chain-logo/USDT.png'
import USDC from '@/assets/images/chain-logo/USDC.png'
import USD1 from '@/assets/images/chain-logo/USD1.png'
import myStonks from '@/assets/images/chain-logo/iconbg.png'
import DropdownSelector from '@/components/DropdownSelector'
import crashlytics from '@react-native-firebase/crashlytics'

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
        key: 'Solana',
        ChainId: '501',
    },
    {
        label: BSC,
        key: 'BNB Chain',
        ChainId: '56',
    },
    {
        label: ETH,
        key: 'Ethereum',
        ChainId: '1',
    },
    {
        label: Base,
        key: 'Base',
        ChainId: '8453',
    },
]
export default function ReceiveCommon({ navigation, close }) {
    const dispatch = useDispatch()
    const { showAlert } = useContext(AlertContext)
    const { copyToClipboard, isCopied, closeAlert } = useCopyText()
    const { t, i18n } = useTranslation()
    const [disablChain, setDisablChain] = useState(false)
    const [currentCoinList, setCurrentCoinList] = useState(coinList[0])
    const [currentChain, setCurrentChain] = useState(chainList[0])
    const [addressConfigInfo, setAddressConfigInfo] = useState({ evm_address: '', sol_address: '' })
    const [sendModule, setSendModule] = useState(false)
    console.log('[ currentChain ] >', currentChain)
    useEffect(() => {
        getAddress()
    }, [sendModule])
    const getAddress = () => {
        getDepositAddress()
            .then((res) => {
                console.log('[ getAddress ] >', res)
                if (res.extra.code == 0) {
                    setAddressConfigInfo({
                        evm_address: res.data.evm_address,
                        sol_address: res.data.sol_address,
                    })
                } else {
                    showAlert(res.extra.msg, { type: 'error' })
                }
            })
            .catch((error) => {
                console.error('[ getDepositAddresserror ] >', error)
                crashlytics().recordError(error)
            })
    }
    return (
        <View className="flex-1">
            <HStack className="items-center justify-between w-full mb-3">
                <Text className=" text-[--color-text]">
                    {t('swaptrade_modal_select_crypto_title')}
                </Text>
                <TouchableOpacity
                    onPress={() => {
                        close()
                        navigation.push('HistoryPop', {
                            name: t('stonks_receive_history'),
                            type: 'receive',
                        })
                    }}
                >
                    <Icon size={20} className="text-[--color-text]" icon="&#xe668;" />
                </TouchableOpacity>
            </HStack>
            <DropdownSelector
                renderTrigger={() => (
                    <View className="w-full h-14 rounded-md px-4 gap-2 flex-row justify-between items-center bg-[--color-background-primary100] ">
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
                )}
                renderItem={(item) => (
                    <View className="flex-row items-center w-full px-4 h-14">
                        <Image
                            source={item.label}
                            style={{
                                width: 24,
                                height: 24,
                                borderRadius: 16,
                                marginRight: 8,
                            }}
                            contentFit="contain"
                        />
                        <Text className={`text-[--color-text] text-[14px] font-[500]`}>
                            {item.key}
                        </Text>
                    </View>
                )}
                options={coinList}
                // isDisable={networkTransactionFee < 0}
                defaultSelectedKey={currentCoinList.key}
                dropdownStyle={{
                    top: 50,
                    maxHeight: 350,
                }}
                onSelect={(opction) => {
                    setCurrentCoinList(opction)
                    // console.log('选中:', key, opction)
                    if (opction.key === 'Stonks100') {
                        setCurrentChain(chainList[0])
                        setDisablChain(true)
                    } else {
                        setDisablChain(false)
                    }
                }}
            />

            <HStack className="items-center justify-between w-full mt-6 mb-4">
                <Text className=" text-[--color-text]">
                    {t('commonall_title_placeholder_select_network')}
                </Text>
            </HStack>

            <DropdownSelector
                renderTrigger={() => (
                    <View className="w-full h-14 rounded-md px-4 gap-2 flex-row justify-between items-center bg-[--color-background-primary100] ">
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
                            <Text
                                className={`${disablChain ? 'text-[--color-text-subtle]' : 'text-[--color-text]'} text-[14px] font-[500]`}
                            >
                                {currentChain.key}
                            </Text>
                        </HStack>
                        <Icon className=" text-[--color-text-weak]" size={14} icon="&#xe640;" />
                    </View>
                )}
                renderItem={(item) => (
                    <View className="flex-row items-center w-full px-4 h-14">
                        <Image
                            source={item.label}
                            style={{
                                width: 24,
                                height: 24,
                                borderRadius: 16,
                                marginRight: 8,
                            }}
                            contentFit="contain"
                        />
                        <Text
                            className={`${disablChain ? 'text-[--color-text-subtle]' : 'text-[--color-text]'} text-[14px] font-[500]`}
                        >
                            {item.key}
                        </Text>
                    </View>
                )}
                options={chainList}
                isDisable={disablChain}
                dropdownStyle={{
                    top: 50,
                    maxHeight: 350,
                }}
                defaultSelectedKey={currentChain.key}
                onSelect={(opction) => {
                    setCurrentChain(opction)

                    // console.log('选中:', opction)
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
                                <Image
                                    source={currentCoinList.label}
                                    style={{
                                        width: 24,
                                        height: 24,
                                        borderRadius: 16,
                                    }}
                                    contentFit="contain"
                                />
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
                        <Text className="flex-1 mr-2 text-[--color-text]">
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
            <HStack className="justify-between items-start mt-4 mb-4 text-[12px]">
                <Text className="text-[--color-text-weak]">{`${t(
                    'stonks_minimum_receiving_amount',
                )}`}</Text>
                <Text className="font-[500] text-[--color-text]">0.01 USDT</Text>
            </HStack>
            <Text className="text-[14px] text-[--color-text-subtle]">
                *{t('stonks_deposit_network_token_warning')}
            </Text>
        </View>
    )
}
