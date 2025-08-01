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
import { PublicKey } from '@solana/web3.js'
import { stockMyAcctPos } from '@/api/us-trade.js'
import { useTranslation } from 'react-i18next'
import { useEffect, useState, useRef, useContext } from 'react'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import { useSelector, useDispatch } from 'react-redux'
import Icon from '@/components/Icon'
import { AlertContext } from '@/layout/AlertContext'
import { getDepositAddress } from '@/api/us-trade.js'
import { stockWithdraw } from '@/api/us-trade.js'
import BigNumber from 'bignumber.js'
const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window')
import { setMyAcctPosList } from '@/store/slices/homeslices'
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
const chainList = [
    {
        label: SOL,
        key: 'Solana',
        ChainId: '501',
    },
    {
        label: BSC,
        key: 'BNB',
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
    {
        label: TRON,
        key: 'TRON',
        ChainId: '195',
    },
]
export default function SendModule({ isFocused }) {
    const dispatch = useDispatch()
    const { showAlert } = useContext(AlertContext)
    const { myAcctPosList } = useSelector((state) => state.home)

    const { t, i18n } = useTranslation()

    const [coinList, setCoinList] = useState([
        {
            label: USDT,
            key: 'USDT',
            balance: '0.00',
            price: '0.00',
        },
    ])
    const [currentCoinList, setCurrentCoinList] = useState(coinList[0])
    const [currentChain, setCurrentChain] = useState(chainList[0])
    const [addressConfigInfo, setAddressConfigInfo] = useState({ evm_address: '', sol_address: '' })
    const [iptValue, setIptValue] = useState('') // 输入框发送地址的值
    const [sendIptValue, setSendIptValue] = useState('') // 输入框发送代币数量的值
    const [networkTransactionFee, setNetworkTransactionFee] = useState(0.5)
    const [currentSelectInfo, setCurrentSelectInfo] = useState({
        icon: '',
        symbol: '',
        availableAssets: '',
    }) // 当前可使用的资产值·
    console.log('[ 我的持仓 ] >', myAcctPosList)
    // useEffect(() => {
    //     getAddress()
    // }, [])
    const getAddress = async () => {
        try {
            const res = await getDepositAddress()
            if (res.extra.code == 0) {
                setAddressConfigInfo({
                    evm_address: res.data.evm_address,
                    sol_address: res.data.sol_address,
                })
            } else {
                showAlert(res.extra.msg, { type: 'error' })
            }
        } catch (error) {
            // message.error('获取地址失败，请稍后重试')
        }
    }

    const getStockMyAcctPos = async () => {
        const res = await stockMyAcctPos({
            symbol: '',
            userId: 1,
        })
        if (res.extra.code == 0) {
            if (res.data.items == null) {
                dispatch(setMyAcctPosList([]))
            } else {
                dispatch(setMyAcctPosList(res.data.items))
            }
        }
    }

    const handleSelectChange = (value) => {
        if (value === 'Ethereum') {
            setNetworkTransactionFee(3)
        } else {
            setNetworkTransactionFee(0.5)
        }
    }

    const handleSelectTokenInfo = (item) => {
        setSendIptValue('')
        if (item.symbol !== 'USDT' && item.symbol !== 'USDC') {
            setCurrentChain(chainList[3])
            setNetworkTransactionFee(-1)
        } else {
            setNetworkTransactionFee(0.5)
        }
    }

    useEffect(() => {
        if (myAcctPosList.length > 0) {
            const resultArray = myAcctPosList.map((item) => {
                if (item.symbol === 'USDT') {
                    return {
                        label: USDT,
                        key: item.symbol,
                        ...item,
                    }
                } else {
                    return {
                        label: myStonks,
                        key: item.symbol,
                        ...item,
                    }
                }
            })
            setCoinList(resultArray)
            setCurrentCoinList(resultArray.find((item) => item.symbol === 'USDT'))
        } else {
            getStockMyAcctPos()
        }
    }, [isFocused])
    const handleSendIptValue = (value) => {
        const reg = /^\d+(\.\d{0,9})?$/
        if (value === '' || reg.test(value)) {
            setSendIptValue(value)
        }
    }
    // 验证以太坊地址 (适用于Ethereum和Base)
    const isEthAddress = (address) => {
        const regex = /^0x[a-fA-F0-9]{40}$/
        return regex.test(address)
    }

    // 验证BNB地址 (与以太坊相同格式)
    const isBnbAddress = (address) => {
        return isEthAddress(address)
    }
    const isSolanaAddress = (address) => {
        try {
            new PublicKey(address)
            return true
        } catch (error) {
            return false
        }
    }
    const handleMaxAmount = () => {
        if (currentCoinList?.balance) {
            handleSendIptValue(currentCoinList?.balance)
        }
    }
    const handelSend = async () => {
        try {
            if (iptValue.trim() == '')
                return showAlert(t('stonks_please_enter_recipient_address'), { type: 'warning' })

            // 根据选择的链验证地址
            let isValidAddress = false
            switch (currentChain.key) {
                case 'Ethereum':
                case 'Base':
                    isValidAddress = isEthAddress(iptValue)
                    if (!isValidAddress)
                        showAlert(t('stonks_please_enter_ethereum_address'), { type: 'warning' })
                    return
                    break
                case 'Solana':
                    isValidAddress = isSolanaAddress(iptValue)
                    if (!isValidAddress)
                        showAlert(t('stonks_please_enter_solana_address'), { type: 'warning' })

                    return
                case 'BNB':
                    isValidAddress = isBnbAddress(iptValue)
                    if (!isValidAddress)
                        showAlert(t('stonks_please_enter_bnb_address'), { type: 'warning' })

                    return
                default:
                    break
            }

            if (!sendIptValue || Number(sendIptValue) <= 0)
                return showAlert(t('stonks_please_enter_amount_send'), { type: 'warning' })

            if (Number(sendIptValue) > Number(currentSelectInfo.availableAssets))
                return showAlert(t('stonks_insufficient_balance'), { type: 'warning' })

            if (sendIptValue - networkTransactionFee < 0) {
                return showAlert(t('stonks_error_insufficient_reserve'), { type: 'warning' })
            }
            const coin =
                currentSelectInfo.symbol === 'USDT'
                    ? currentSelectInfo.symbol
                    : currentSelectInfo.symbol + '.M'
            let params = {
                chainType: currentChain.ChainId,
                addressTo: iptValue,
                amount: Number(sendIptValue),
                coin: coin,
            }

            const res = await stockWithdraw({ ...params })
            if (res.code == 0) {
                showAlert(`${t('stonks_withdrawal_successful')}`)
                setOpenSend(false)
            } else {
                showAlert(res.msg || '发送失败', { type: 'error' })
            }
        } catch (error) {
            // message.error('发送失败，请稍后重试')
            console.error('[ 发送error ] >', error)
        }
    }

    return (
        <View className="flex-1 px-4">
            <HStack className="items-center justify-between w-full mb-3">
                <Text className="text-[--color-text-weak]">发送至</Text>
                <Icon size={20} className="text-[--color-text]" icon="&#xe668;" />
            </HStack>

            <DropdownMenu
                trigger={({ ...props }) => (
                    <TouchableOpacity {...props} disabled={networkTransactionFee < 0}>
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
                                <Text
                                    className={`${networkTransactionFee < 0 ? 'text-[--color-text-subtle]' : 'text-[--color-text]'} text-[14px] font-[500]`}
                                >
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
                itemElement="chainDefault"
                style={{ width: SCREEN_WIDTH - 32 }}
                defaultSelectedKey={currentChain.key}
                onSelect={(key, opction) => {
                    setCurrentChain(opction)
                    handleSelectChange(key)
                    // console.log('选中:', key, opction)
                }}
            />
            <Input
                className="h-14 mt-2 border-0 w-full rounded bg-[--color-background-primary50]"
                variant="outline"
                size="md"
                isDisabled={false}
                isInvalid={false}
                isReadOnly={false}
            >
                <InputField
                    className="text-[--color-text-subtle]"
                    placeholderTextColor="#afafaf"
                    placeholder={t('stonks_enter_recipient_address')}
                    value={iptValue}
                    onChangeText={(text) => setIptValue(text)}
                />
            </Input>
            <VStack className="p-4 rounded mt-8 bg-[--color-background-primary100]">
                <DropdownMenu
                    trigger={({ ...props }) => (
                        <TouchableOpacity {...props}>
                            <View className="flex-row items-center w-full h-14 ">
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
                                        value={sendIptValue}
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
                    itemElement="chainAsset"
                    style={{ width: SCREEN_WIDTH - 32 }}
                    defaultSelectedKey={currentCoinList.key}
                    onSelect={(key, opction) => {
                        setCurrentCoinList(opction)
                        handleSelectTokenInfo(opction)
                        // console.log('选中:', key, opction)
                    }}
                />
                <HStack className="items-center justify-between w-full mt-2 mb-4">
                    {networkTransactionFee > 0 ? (
                        <Text className=" text-[--color-text]">
                            {sendIptValue ? '$' + sendIptValue : '$0'}
                        </Text>
                    ) : (
                        <View></View>
                    )}
                    <HStack className="items-center gap-1">
                        <Icon size={16} className=" text-[--color-text-subtle]" icon="&#xe610;" />
                        <Text className="text-[--color-text-subtle] text-[14px]">
                            {Number(currentCoinList.balance).toLocaleString() || 0.0}
                        </Text>
                        <TouchableOpacity onPress={() => handleMaxAmount()}>
                            <Text className="text-[--sys-tertiary-tertiary-500] text-[14px]">
                                {t('commonall_enterfield_btn_max')}
                            </Text>
                        </TouchableOpacity>
                    </HStack>
                </HStack>
                {sendIptValue &&
                    currentCoinList.balance &&
                    Number(sendIptValue) > Number(currentCoinList.balance) && (
                        <Text className="text-[12px] text-[--color-text-error]">
                            {`${t('stonks_invalid_token_amount')}`}
                        </Text>
                    )}
            </VStack>
            {networkTransactionFee > 0 ? (
                <View className="flex-row justify-between items-center text-[--color-text-subtle] text-[12px] mt-[14px]">
                    <VStack className=" gap-[5px] w-5/12">
                        <Text className="text-[--color-text]">
                            {t('stonks_transaction_estimated_amount')}:
                        </Text>
                        <Text className="text-[--color-text]">
                            {sendIptValue &&
                            new BigNumber(sendIptValue)
                                .minus(networkTransactionFee)
                                .isGreaterThan(0)
                                ? new BigNumber(sendIptValue)
                                      .minus(networkTransactionFee)
                                      .toString()
                                : '0'}{' '}
                            USDT
                        </Text>
                    </VStack>
                    <Text className="flex-row gap-[5px]">
                        {t('commonall_column_tab_network_fee')}
                        <Text className="text-[--color-text]">{networkTransactionFee} USDT</Text>
                    </Text>
                </View>
            ) : (
                ''
            )}
            <TouchableOpacity
                className="w-full h-14 rounded-full mt-8 px-4 bg-[--color-text] items-center justify-center"
                onPress={() => handelSend()}
            >
                <Text className="text-[--color-text-high] text-lg">
                    {t('commonall_button_text_send')}
                </Text>
            </TouchableOpacity>
        </View>
    )
}
