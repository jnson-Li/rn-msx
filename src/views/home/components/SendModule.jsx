import {
    Text,
    View,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    Platform,
} from 'react-native'
import { Image } from 'expo-image'
import { PublicKey } from '@solana/web3.js'
import { stockMyAcctPos } from '@/api/us-trade.js'
import { useTranslation } from 'react-i18next'
import { useEffect, useState, useRef, useContext } from 'react'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import { useSelector, useDispatch } from 'react-redux'
import crashlytics from '@react-native-firebase/crashlytics'

import Icon from '@/components/Icon'
import { AlertContext } from '@/layout/AlertContext'
import Separator from '@/components/Separator'
import { stockWithdraw } from '@/api/us-trade.js'
import BigNumber from 'bignumber.js'
import { setMyAcctPosList } from '@/store/slices/homeslices'
import { Button, ButtonText, ButtonSpinner } from '@/components/ui/button'
import {
    Actionsheet,
    ActionsheetContent,
    ActionsheetDragIndicator,
    ActionsheetDragIndicatorWrapper,
    ActionsheetBackdrop,
} from '@/components/ui/actionsheet'
import SOL from '@/assets/images/chain-logo/SOL.png'
import ETH from '@/assets/images/chain-logo/ETH.png'
import BSC from '@/assets/images/chain-logo/BSC.png'
import Base from '@/assets/images/chain-logo/Base.png'
import TRON from '@/assets/images/chain-logo/TRON.png'
import USDT from '@/assets/images/chain-logo/USDT.png'
import myStonks from '@/assets/images/chain-logo/iconbg.png'
import DropdownSelector from '@/components/DropdownSelector'
import DismissKeyboard from '@/components/DismissKeyboard'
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
export default function SendModule({ isFocused, navigation, close, currentAmount }) {
    const dispatch = useDispatch()
    const { showAlert } = useContext(AlertContext)
    // const { myAcctPosList } = useSelector((state) => state.home)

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
    const [iptValue, setIptValue] = useState('') // 输入框发送地址的值
    const [sendIptValue, setSendIptValue] = useState('') // 输入框发送代币数量的值
    const [networkTransactionFee, setNetworkTransactionFee] = useState(0.5)
    const [buyLoading, setBuyLoading] = useState(false)
    const [confirmSendModule, setConfirmSendModule] = useState(false)

    const [currentSelectInfo, setCurrentSelectInfo] = useState({
        icon: '',
        symbol: '',
        availableAssets: '',
    }) // 当前可使用的资产值·
    // console.log('[ 我的持仓 ] >', myAcctPosList)

    const confirmSendModuleClose = () => {
        setConfirmSendModule(false)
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
        if (currentAmount?.items && currentAmount?.items?.length > 0) {
            const resultArray = currentAmount?.items?.map((item) => {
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
    }, [])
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
            setBuyLoading(true)

            const coin =
                currentCoinList.symbol === 'USDT'
                    ? currentCoinList.symbol
                    : currentCoinList.symbol + '.M'
            let params = {
                chainType: Number(currentChain.ChainId),
                addressTo: iptValue,
                amount: Number(sendIptValue),
                coin: coin,
            }

            const res = await stockWithdraw({ ...params })
            console.log('[ restibi ] >', res)
            if (res.extra.code == 0) {
                showAlert(`${t('stonks_withdrawal_successful')}`)
                setConfirmSendModule(false)
            } else {
                showAlert(res.extra.msg || '发送失败', { type: 'error' })
                console.error('[ 提币失败 ] >', res.extra.raw)
            }
        } catch (error) {
            console.error('[ 提币失败 ] >', error)
            crashlytics().recordError(error)
        } finally {
            setBuyLoading(false)
        }
    }

    const sendBtn = () => {
        if (iptValue.trim() == '')
            return showAlert(t('stonks_please_enter_recipient_address'), { type: 'warning' })

        // 根据选择的链验证地址
        let isValidAddress = false
        switch (currentChain.key) {
            case 'Ethereum':
            case 'Base':
                isValidAddress = isEthAddress(iptValue)
                if (!isValidAddress)
                    return showAlert(t('stonks_please_enter_ethereum_address'), { type: 'warning' })
                break
            case 'Solana':
                isValidAddress = isSolanaAddress(iptValue)
                if (!isValidAddress)
                    return showAlert(t('stonks_please_enter_solana_address'), { type: 'warning' })
                break
            case 'BNB':
                isValidAddress = isBnbAddress(iptValue)
                if (!isValidAddress)
                    return showAlert(t('stonks_please_enter_bnb_address'), { type: 'warning' })

            default:
                break
        }
        // console.log('[ 111111 ] >', sendIptValue, currentSelectInfo)
        if (!sendIptValue || Number(sendIptValue) <= 0)
            return showAlert(t('stonks_please_enter_amount_send'), { type: 'warning' })

        if (Number(sendIptValue) > Number(currentCoinList.balance))
            return showAlert(t('stonks_insufficient_balance'), { type: 'warning' })

        if (sendIptValue - networkTransactionFee < 0) {
            return showAlert(t('stonks_error_insufficient_reserve'), { type: 'warning' })
        }
        setConfirmSendModule(true)
    }

    return (
        <DismissKeyboard>
            <View className="flex-1">
                <HStack className="items-center justify-between w-full mb-3">
                    <Text className="text-[--color-text-weak]">{t('stonks_send_to')}</Text>
                    <TouchableOpacity
                        onPress={() => {
                            close()
                            navigation.push('HistoryPop', {
                                name: t('stonks_send_history'),
                                type: 'send',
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
                    options={chainList}
                    isDisable={networkTransactionFee < 0}
                    dropdownStyle={{
                        top: 50,
                        maxHeight: 350,
                    }}
                    defaultSelectedKey={currentChain.key}
                    onSelect={(opction) => {
                        setCurrentChain(opction)
                        handleSelectChange(opction.key)
                        // console.log('选中:', opction)
                    }}
                />

                <Input
                    className="h-14 mt-2 border-0 w-full  rounded bg-[--color-background-primary50]"
                    variant="outline"
                    size="md"
                    isDisabled={false}
                    isInvalid={false}
                    isReadOnly={false}
                >
                    <InputField
                        className="text-[--color-text]"
                        placeholderTextColor="#afafaf"
                        // multiline={true}
                        placeholder={t('stonks_enter_recipient_address')}
                        value={iptValue}
                        onChangeText={(text) => setIptValue(text)}
                    />
                </Input>
                <VStack className="py-4 rounded mt-8 bg-[--color-background-primary100]">
                    <DropdownSelector
                        renderTrigger={() => (
                            <View className="w-full h-14 px-4 rounded-md gap-2 flex-row justify-between items-center bg-[--color-background-primary100] ">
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
                        )}
                        renderItem={(item) => (
                            <View className="flex-row items-center w-full px-4 h-14">
                                <HStack className="items-center justify-between w-full px-2 h-14">
                                    <View className={`flex-row gap-1 items-center justify-start`}>
                                        <Image
                                            source={item.label}
                                            style={{
                                                width: 20,
                                                height: 20,
                                                borderRadius: 16,
                                            }}
                                            contentFit="contain"
                                        />
                                        <Text className="text-[--color-text] text-[12px]">
                                            {item.key}
                                        </Text>
                                    </View>
                                    <VStack className="items-end justify-center gap-2">
                                        <Text className="text-[--color-text] text-[12px]">
                                            {item.balance}
                                        </Text>
                                        <Text className="text-[--color-text-weak]  text-[14px]">
                                            $ {item.price}
                                        </Text>
                                    </VStack>
                                </HStack>
                                <Separator className="my-0" />
                            </View>
                        )}
                        options={coinList}
                        defaultSelectedKey={currentCoinList.key}
                        dropdownStyle={{
                            top: 50,
                            maxHeight: 350,
                        }}
                        onSelect={(opction) => {
                            setCurrentCoinList(opction)
                            handleSelectTokenInfo(opction)
                            console.log('选中:', opction)
                        }}
                    />

                    <HStack className="items-center justify-between w-full px-4 mt-2 mb-4">
                        {networkTransactionFee > 0 ? (
                            <Text className=" text-[--color-text]">
                                {sendIptValue ? '$' + sendIptValue : '$0'}
                            </Text>
                        ) : (
                            <View></View>
                        )}
                        <HStack className="items-center gap-1">
                            <Icon
                                size={16}
                                className=" text-[--color-text-subtle]"
                                icon="&#xe610;"
                            />
                            <Text className="text-[--color-text-subtle] text-[14px]">
                                {Number(currentCoinList.balance).toLocaleString() || 0.0}
                            </Text>
                            <TouchableOpacity onPress={() => handleMaxAmount()}>
                                <Text
                                    className="text-[--sys-tertiary-tertiary-500]"
                                    style={{
                                        textAlign: 'center',
                                        includeFontPadding: false,
                                        height:
                                            Platform.OS === 'android' && i18n.language != 'en'
                                                ? 19
                                                : 18,
                                        textAlignVertical: 'bottom',
                                        fontSize: 14,
                                    }}
                                >
                                    {t('commonall_enterfield_btn_max')}
                                </Text>
                            </TouchableOpacity>
                        </HStack>
                    </HStack>
                    {sendIptValue &&
                        currentCoinList.balance &&
                        Number(sendIptValue) > Number(currentCoinList.balance) && (
                            <Text className="text-[12px] ml-4 text-[--color-text-error]">
                                {`${t('stonks_invalid_token_amount')}`}
                            </Text>
                        )}
                </VStack>
                {networkTransactionFee > 0 ? (
                    <VStack className="mt-[14px]">
                        <HStack className="items-center justify-between">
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
                        </HStack>
                        <HStack className="items-center justify-between mt-4">
                            <Text className="text-[--color-text] ">
                                {t('commonall_column_tab_network_fee')}
                            </Text>
                            <Text className="text-[--color-text]">
                                {networkTransactionFee} USDT
                            </Text>
                        </HStack>
                    </VStack>
                ) : (
                    ''
                )}

                <Button
                    className="w-full h-14 rounded-full mt-10 px-4 bg-[--color-text] items-center justify-center"
                    onPress={() => {
                        sendBtn()
                    }}
                    // disabled={buyLoading}
                >
                    {/* {buyLoading && <ButtonSpinner color={'#d9d9d9'} />} */}

                    <ButtonText className="text-[--color-text-high] text-lg">
                        {t('commonall_button_text_send')}
                    </ButtonText>
                </Button>
                <Actionsheet
                    isOpen={confirmSendModule}
                    snapPoints={[50]}
                    onClose={confirmSendModuleClose}
                >
                    <ActionsheetBackdrop className="bg-[#444]" />
                    <ActionsheetContent className="bg-[--bg-color] border-0">
                        <ActionsheetDragIndicatorWrapper>
                            <ActionsheetDragIndicator className="bg-[--color-text] w-10 mb-4" />
                        </ActionsheetDragIndicatorWrapper>
                        <View className="flex-1">
                            <HStack className="items-center justify-between w-full">
                                <Text className="text-[--color-text] text-[20px] font-[500]">
                                    {t('stonks_withdraw_confirm')}
                                </Text>

                                <TouchableOpacity onPress={() => confirmSendModuleClose()}>
                                    <Icon
                                        size={20}
                                        className=" text-[--color-text]"
                                        icon="&#xe63e;"
                                    />
                                </TouchableOpacity>
                            </HStack>
                            <Separator />
                            <VStack>
                                <HStack className="items-center justify-between w-full mt-6">
                                    <Text className="text-[--color-text-subtle]">
                                        {t('stonks_withdraw_network')}
                                    </Text>
                                    <Text className="text-[--color-text]">{currentChain.key}</Text>
                                </HStack>
                                <HStack className="items-center justify-between w-full mt-4">
                                    <Text className="text-[--color-text-subtle]">
                                        {t('stonks_withdraw_currency')}
                                    </Text>
                                    <Text className="text-[--color-text]">
                                        {currentCoinList.key}
                                    </Text>
                                </HStack>
                                <HStack className="items-center justify-between w-full mt-4">
                                    <Text className="text-[--color-text-subtle]">
                                        {t('stonks_withdraw_address')}
                                    </Text>
                                    <Text className="text-[--color-text] w-3/5 text-right ">
                                        {iptValue}
                                    </Text>
                                </HStack>
                                <HStack className="items-center justify-between w-full mt-4">
                                    <Text className="text-[--color-text-subtle]">
                                        {t('stonks_withdraw_amount')}
                                    </Text>
                                    <Text className="text-[--color-text]">{sendIptValue}</Text>
                                </HStack>
                            </VStack>
                        </View>
                        <Button
                            className="w-full h-14 rounded-full mt-10 mb-10 px-4 bg-[--color-text] items-center justify-center"
                            onPress={() => {
                                handelSend()
                            }}
                            disabled={buyLoading}
                        >
                            {buyLoading && <ButtonSpinner color={'#d9d9d9'} />}

                            <ButtonText className="text-[--color-text-high] text-lg">
                                {t('commonall_filter_btn_apply')}
                            </ButtonText>
                        </Button>
                    </ActionsheetContent>
                </Actionsheet>
            </View>
        </DismissKeyboard>
    )
}
