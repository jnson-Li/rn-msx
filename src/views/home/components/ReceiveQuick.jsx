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
                                    className="text-[--color-text-subtle] px-0 text-[24px] font-[600]"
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
                isChain={true}
                style={{ width: SCREEN_WIDTH - 32 }}
                defaultSelectedKey="nowPrice"
                onSelect={(key, opction) => {
                    setCurrentCoinList(opction)
                    // console.log('选中:', key, opction)
                }}
            />

            <TouchableOpacity
                className="w-full h-14 rounded-full mt-8 px-4 bg-[--color-text] items-center justify-center"
                onPress={() => {}}
            >
                <Text className="text-[--color-text-high] text-lg">支付</Text>
            </TouchableOpacity>
        </View>
    )
}
