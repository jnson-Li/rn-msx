import { View, Text, Pressable, TouchableOpacity } from 'react-native'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import TopTabs from '@/components/Toptabs'
import StepSelector from '@/components/StepSelector'
import Icon from '@/components/Icon'
import React, { use, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import DropdownSelector from '@/components/DropdownSelector'
import MyPosition from '@/views/contract/components/MyPosition'
import CurrentCommission from '@/views/contract/components/CurrentCommission'
import HistoryTrade from '@/views/contract/components/HistoryTrade'
import ContractMoneyRate from '@/views/contract/components/ContractMoneyRate'
import ContractHoldingHistory from '@/views/contract/components/ContractHoldingHistory'
import Button from '@/components/Button'
import SettingRow from '@/components/SettingRow'
import { useDispatch, useSelector } from 'react-redux'
import { setContractOrderType } from '@/store/slices/contractslices.js'
import { useToast } from '@/hooks/useToast.jsx'
import { formatDecimalInput } from '@/utils/utils'
import { calculateActualMargin } from '@/views/contract/utils'
export default function Order({
    stopProfitRef,
    closeThePositionRef,
    closeThePositionBuyRef,
    closeThePositionSellRef,
    adjustMarginRef,
    orderType = 'limit',
    orderInputInfo,
    changeOrderInputInfo,
}) {
    const currentContract = useSelector((state) => state.contract.currentContract)
    const contractPublicInfo = useSelector((state) => state.contract.contractPublicInfo)
    const leverage = useSelector((state) => state.contract.contractUserConfig?.leverage)
    const marginMode = useSelector((state) => state.contract.contractUserConfig?.marginMode)
    const [options, setOptions] = useState([
        { key: 'amount', label: 'USDT' },
        { key: 'number', label: currentContract?.symbol },
    ])

    const dispatch = useDispatch()

    const toast = useToast()
    // 切换币种
    const [currencyTypeSelect, setCurrencyTypeSelect] = useState(options[0])
    const [walletBalance, setWalletBalance] = useState(contractPublicInfo?.balance || 0) // 钱包余额
    const [userInputInfo, setUserInputInfo] = useState(orderInputInfo || {})

    const [scroolValue, setScroolValue] = useState(0)
    const [totalAmount, setTotalAmount] = useState(0)
    const [userSelectMode, setUserSelectMode] = useState('amount')
    //杠杆倍数
    const handleLeargeChange = (number) => {
        console.log('触发了！！！！！！！！！', number)
        setUserInputInfo((prev) => {
            return {
                ...prev,
                number: number,
            }
        })
    }
    useEffect(() => {
        // 计算总金额
        const newTotalAmount = (walletBalance * (scroolValue / 100) * leverage).toFixed(2)
        setTotalAmount(newTotalAmount)
        // 计算数量
        const caculateNumber = (newTotalAmount / currentContract?.price).toFixed(2)
        console.log('newTotalAmount', newTotalAmount)

        // 判断当前所处模式并执行相应操作
        if (currencyTypeSelect.key === 'amount') {
            setUserSelectMode('amount')
            handleLeargeChange(newTotalAmount)
        }

        if (currencyTypeSelect.key === 'number') {
            setUserSelectMode('number')
            handleLeargeChange(caculateNumber)
        }

        console.log('aaaaaaaaaaaaaabs', currencyTypeSelect, scroolValue)
    }, [scroolValue, walletBalance, leverage, currencyTypeSelect])

    useEffect(() => {
        setWalletBalance(contractPublicInfo?.balance || 0)
    }, [contractPublicInfo?.balance])

    useEffect(() => {
        const newOptions = [
            { key: 'amount', label: 'USDT' },
            { key: 'number', label: currentContract?.symbol },
        ]
        setOptions(newOptions)
        setCurrencyTypeSelect(newOptions[0])
    }, [currentContract?.symbol])

    useEffect(() => {
        changeOrderInputInfo(userInputInfo)
    }, [userInputInfo])

    useEffect(() => {
        dispatch(setContractOrderType(orderType))
    }, [orderType])

    useEffect(() => {
        if (!currentContract?.price) return
        setUserInputInfo({
            ...userInputInfo,
            price: formatDecimalInput(currentContract?.price, 2),
        })
    }, [currentContract?.price])

    const calculateLiquidationPrices = () => {
        if (!currentContract.price || !userInputInfo?.number || !currentContract?.holdMarginRate) {
            return { longPrice: '', shortPrice: '' }
        }
        const openPrice = parseFloat(currentContract.price)
        const openValue = parseFloat(userInputInfo?.number)
        const holdMarginRate = parseFloat(currentContract?.holdMarginRate)
        // 维持保证金 = 开仓价值 * 维持保证金率
        const maintainMargin = openValue * holdMarginRate

        // 区分全仓/逐仓
        let totalMargin = 0
        if (marginMode === 1) {
            // 全仓，取账户余额
            totalMargin = contractPublicInfo?.balance ? parseFloat(contractPublicInfo?.balance) : 0
        } else {
            // 逐仓，取用户输入的保证金（和杠杆相关，和下方保证金算法一致）
            const margin = calculateActualMargin(
                Number(userInputInfo?.number),
                Number(leverage) || 1,
            )?.actualMargin
            totalMargin = margin ? margin : 0
        }

        // 多仓强平价
        let longLiquidationPrice = openPrice * (1 - (totalMargin - maintainMargin) / openValue)
        // 空仓强平价
        let shortLiquidationPrice = openPrice * (1 + (totalMargin - maintainMargin) / openValue)

        // 校验
        if (
            isNaN(longLiquidationPrice) ||
            !isFinite(longLiquidationPrice) ||
            longLiquidationPrice <= 0
        ) {
            longLiquidationPrice = 0
        }
        if (
            isNaN(shortLiquidationPrice) ||
            !isFinite(shortLiquidationPrice) ||
            shortLiquidationPrice <= 0
        ) {
            shortLiquidationPrice = 0
        }

        return {
            longPrice: String(longLiquidationPrice),
            shortPrice: String(shortLiquidationPrice),
        }
    }

    useEffect(() => {
        const { longPrice, shortPrice } = calculateLiquidationPrices()
        setUserInputInfo((prev) => {
            return {
                ...prev,
                longPrice,
                shortPrice,
            }
        })
    }, [currentContract, contractPublicInfo?.balance, userInputInfo?.number, leverage, marginMode])
    const verifyFunc = () => {
        const price = Number(userInputInfo?.price)
        const number = Number(userInputInfo?.number)
        if (!price || price <= 0) {
            if (orderType === 'limit') {
                toast.show({
                    message: '请输入有效合约价格',
                    type: 'warning',
                    position: 'top',
                    offset: -80,
                    // theme: 'dark',
                })
                return false
            }
        }
        if (!number || number <= 0) {
            toast.show({
                message: '请输入有效合约数量',
                type: 'warning',
                position: 'top',
                offset: -80,
                // theme: 'dark',
            })
            return false
        }
        return true
    }

    // console.log('leverage>>>>>>>>>>>', leverage)
    return (
        <>
            <Text className="text-[--color-text-primary] text-[14px] font-[500]">价格 (USD)</Text>
            {orderType === 'limit' && (
                <VStack space="md" className="flex-row justify-between pt-3">
                    <View className="bg-[--color-background-primary100] px-[16px] py-[8px] rounded-[6] flex-1">
                        <Input
                            variant="outline"
                            isDisabled={false}
                            isInvalid={false}
                            isReadOnly={false}
                            className="w-full border-0 h-[25px] ml-[-10px] flex-1"
                        >
                            <InputField
                                placeholder="价格"
                                keyboardType="numeric"
                                maxLength={11}
                                value={userInputInfo.price}
                                placeholderTextColor="#afafaf"
                                onChangeText={(text) => {
                                    setUserInputInfo({
                                        ...userInputInfo,
                                        price: formatDecimalInput(text, 2),
                                    })
                                }}
                                className="text-[--color-text]"
                            />
                        </Input>
                    </View>
                    <TouchableOpacity
                        onPress={() => {
                            console.log('正常打印a')

                            setUserInputInfo({
                                ...userInputInfo,
                                price: formatDecimalInput(currentContract?.price || '0', 2),
                            })
                        }}
                    >
                        <View className="bg-[--color-background-primary100] h-[44] rounded-[6]">
                            <Text className="text-[--color-text] text-[14px] px-[16px] py-[12px]">
                                最新
                            </Text>
                        </View>
                    </TouchableOpacity>
                </VStack>
            )}
            {orderType === 'market' && (
                <View className="mt-3 h-[44] items-center justify-center bg-[--color-background-primary100] px-[16px] py-[8px] rounded-[6] flex ">
                    <Text className="text-[--color-text-subtle] text-[14px] font-[500]">市价</Text>
                </View>
            )}

            <HStack className="justify-between pt-5 pb-3">
                <Text className="text-[--color-text-subtle] text-[12px]">
                    数量 {`(${currencyTypeSelect?.label})`}
                </Text>
                <VStack className="flex-row items-center">
                    <Icon size={12} color="--color-text" icon="&#xe653;" />
                    <Text className="text-[--color-text] ml-2 font-[500] text-[12px]">
                        {walletBalance} USD
                    </Text>
                </VStack>
            </HStack>
            <VStack>
                <View className="bg-[--color-background-primary100] flex-col  py-[12px] px-[16px] rounded-[6]">
                    <View className="flex-row items-center justify-between ">
                        <Input
                            variant="outline"
                            isDisabled={false}
                            isInvalid={false}
                            isReadOnly={false}
                            className="w-full border-0 ml-[-10px] h-[25px] flex-1"
                        >
                            <InputField
                                placeholder="数量"
                                keyboardType="numeric"
                                maxLength={11}
                                value={userInputInfo.number}
                                placeholderTextColor="#afafaf"
                                onChangeText={(text) => {
                                    setUserInputInfo({
                                        ...userInputInfo,
                                        number: formatDecimalInput(text),
                                    })
                                }}
                                className="text-[--color-text] text-[14px] font-[500]"
                            />
                        </Input>
                        <DropdownSelector
                            renderTrigger={() => (
                                <View className="flex-row gap-[4px] items-center">
                                    <Text className="text-[--color-text]  text-[14px] font-[500]">
                                        {currencyTypeSelect?.label}
                                    </Text>
                                    <Icon size={16} color="--color-text" icon="&#xe638;" />
                                </View>
                            )}
                            renderItem={(item) => (
                                <View className="w-[100%] flex-row justify-center items-center px-2 py-2">
                                    <Text className="text-[--color-text] text-[14px] font-[400]">
                                        {item.label}
                                    </Text>
                                </View>
                            )}
                            dropdownStyle={{
                                top: 30,
                                right: 0,
                                minWidth: 120,
                                maxHeight: 350,
                            }}
                            options={options}
                            defaultSelectedKey={currencyTypeSelect?.key}
                            onSelect={(opction) => {
                                setCurrencyTypeSelect(opction)
                            }}
                            // disabledKeys={['USDT']}
                        />
                    </View>
                    {totalAmount && (
                        <Text className="text-[--color-text-subtle] text-[12px] font-[400]">
                            ${totalAmount}
                        </Text>
                    )}
                </View>
            </VStack>
            <View className="w-full px-4 pt-2">
                <StepSelector
                    steps={[0, 25, 50, 75, 100]}
                    disableSliding={false}
                    onValueChange={setScroolValue}
                    customSymbol="%"
                />
            </View>
            {/**** 是否到交易时间 1751423677919  targetTime */}
            <View className="py-3">
                {/* {userInputInfo?.number > walletBalance && (
                    <View className="mb-3">
                        <VStack className="flex-row mb-3 pt-[8px] pb-[8px] px-3 rounded-[8px] bg-[--background-color-bg-tip]  gap-[8px]">
                            <View className="w-[16px] h-[16px] bg-[#febe55]  rounded-full">
                                <Text className="text-[--bg-color] leading-[16px] text-[14px] font-[500] text-center">
                                    !
                                </Text>
                            </View>
                            <Text className="text-[--color-text-weak] leading-[16px] text-[14px] font-[500]">
                                你没有足够多的{currencyTypeSelect.label}
                            </Text>
                        </VStack>
                        <Button
                            title={`${currencyTypeSelect.label}余额不足`}
                            type="disable"
                            isRounded
                            fontColor="--color-text-subtle-weak"
                            isDisabled
                        ></Button>
                    </View>
                )} */}
                {/* 钱包余额大于0 且大于用户输入的数量 */}
                {/* {walletBalance > 0 && walletBalance >= userInputInfo?.number && (
                    <>
                        
                    </>
                )} */}
                <Button
                    title={`${calculateActualMargin(Number(userInputInfo.number), Number(leverage) || 1).originalBalance > Number(walletBalance) ? currencyTypeSelect?.label + '余额不足' : '买入/做多'}`}
                    type="green"
                    isRounded
                    isDisabled={
                        calculateActualMargin(Number(userInputInfo.number), Number(leverage) || 1)
                            .originalBalance > Number(walletBalance)
                    }
                    fontColor="--color-text-white"
                    onPress={() => {
                        verifyFunc() && closeThePositionBuyRef.current?.open()
                    }}
                ></Button>

                <View className="py-4">
                    <SettingRow
                        leftContent={{
                            value: '开仓价格',
                            color: 'grey',
                            size: 'sm',
                        }}
                        rightContent={{
                            value: (userInputInfo?.price ? userInputInfo?.price : '--') + ' USD',
                            size: 'sm',
                            weight: 'bold',
                        }}
                        // className="py-1"
                    />
                    <SettingRow
                        leftContent={{
                            value: '预估强平价格',
                            color: 'grey',
                            size: 'sm',
                        }}
                        rightContent={{
                            value: Number(userInputInfo?.longPrice).toFixed(2) + ' USD',
                            size: 'sm',
                            weight: 'bold',
                        }}
                        className="py-3"
                    />
                    <SettingRow
                        leftContent={{
                            value: '保证金',
                            color: 'grey',
                            size: 'sm',
                        }}
                        rightContent={{
                            value:
                                (userInputInfo?.number
                                    ? calculateActualMargin(
                                          Number(userInputInfo.number || 0),
                                          Number(leverage || 1),
                                      ).actualMargin
                                    : '--') + ' USD',
                            size: 'sm',
                            weight: 'bold',
                        }}
                        // className="py-2"
                    />
                </View>
                <Button
                    title={`${calculateActualMargin(Number(userInputInfo.number), Number(leverage) || 1).originalBalance > Number(walletBalance) ? currencyTypeSelect?.label + '余额不足' : '卖出/做空'}`}
                    type="red"
                    isRounded
                    isDisabled={
                        calculateActualMargin(Number(userInputInfo.number), Number(leverage) || 1)
                            .originalBalance > Number(walletBalance)
                    }
                    fontColor="--color-text-white"
                    onPress={() => {
                        verifyFunc() && closeThePositionSellRef.current?.open()
                    }}
                ></Button>
                <View className="py-4">
                    <SettingRow
                        leftContent={{
                            value: '开仓价格',
                            color: 'grey',
                            size: 'sm',
                        }}
                        rightContent={{
                            value: (userInputInfo?.price ? userInputInfo?.price : '--') + ' USD',
                            size: 'sm',
                            weight: 'bold',
                        }}
                        // className="py-1"
                    />
                    <SettingRow
                        leftContent={{
                            value: '预估强平价格',
                            color: 'grey',
                            size: 'sm',
                        }}
                        rightContent={{
                            value: Number(userInputInfo?.shortPrice).toFixed(2) + ' USD',
                            size: 'sm',
                            weight: 'bold',
                        }}
                        className="py-3"
                    />
                    <SettingRow
                        leftContent={{
                            value: '保证金',
                            color: 'grey',
                            size: 'sm',
                        }}
                        rightContent={{
                            value:
                                (userInputInfo?.number
                                    ? calculateActualMargin(
                                          Number(userInputInfo.number || 0),
                                          Number(leverage || 1),
                                      ).actualMargin
                                    : '--') + ' USD',
                            size: 'sm',
                            weight: 'bold',
                        }}
                        // className="py-2"
                    />
                </View>
                <Text className="text-[--color-text-subtle-weak] text-[10px] font-[400]">
                    金额均基于当前市场状况估算
                </Text>
            </View>
        </>
    )
}
