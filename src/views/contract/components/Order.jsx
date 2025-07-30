import { View, Text, Pressable, TouchableOpacity } from 'react-native'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import TopTabs from '@/components/Toptabs'
import StepSelector from '@/components/StepSelector'
import Icon from '@/components/Icon'
import React, { use, useEffect, useMemo, useRef, useState } from 'react'
import DropdownMenu from '@/components/DropdownMenu'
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
    const [options, setOptions] = useState([
        { key: currentContract?.symbol + orderType, label: currentContract?.symbol },
        { key: 'USDT', label: 'USDT' },
    ])

    const dispatch = useDispatch()

    const toast = useToast()
    // 切换币种
    const [currencyTypeSelect, setCurrencyTypeSelect] = useState(options[0])
    const [walletBalance, setWalletBalance] = useState(contractPublicInfo?.balance || 0) // 钱包余额
    const [userInputInfo, setUserInputInfo] = useState(orderInputInfo || {})
    //杠杆倍数
    const handleLeargeChange = (value) => {
        console.log('触发了！！！！！！！！！', value)
        setUserInputInfo((prev) => {
            // console.log('value', prev)
            return {
                ...prev,
                leverage: value,
            }
        })
    }

    useEffect(() => {
        console.log('[ walletBalance ] >', contractPublicInfo?.balance)

        setWalletBalance(contractPublicInfo?.balance || 0)
    }, [contractPublicInfo?.balance])

    useEffect(() => {
        const newOptions = [
            { key: currentContract?.symbol + orderType, label: currentContract?.symbol },
            { key: 'USDT', label: 'USDT' },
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
    // console.log('opctions>>>>>>>>>>>', opctions[0])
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
                            setUserInputInfo({
                                ...userInputInfo,
                                price: formatDecimalInput(currentContract?.price, 2),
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
                        <DropdownMenu
                            trigger={({ ...props }) => (
                                <Pressable {...props}>
                                    <View className="flex-row gap-[4px] items-center">
                                        <Text className="text-[--color-text]  text-[14px] font-[500]">
                                            {currencyTypeSelect?.label}
                                        </Text>
                                        <Icon size={16} color="--color-text" icon="&#xe638;" />
                                    </View>
                                </Pressable>
                            )}
                            placement="bottom"
                            className="bg-[--bg-color]"
                            options={options}
                            defaultSelectedKey={currencyTypeSelect?.key}
                            onSelect={(key, opction) => {
                                setCurrencyTypeSelect(opction)
                                // console.log('选中:', key, opction)
                            }}
                        />
                    </View>
                    {userInputInfo?.number && (
                        <Text className="text-[--color-text-subtle] text-[12px] font-[400]">
                            ${userInputInfo?.number}
                        </Text>
                    )}
                </View>
            </VStack>
            {/* <View className="w-full px-4 pt-2">
                <StepSelector
                    steps={['1', '25', '50', '75', '100']}
                    // defaultValue="55"
                    tooltip
                    onValueChange={(value) => handleLeargeChange(value)}
                />
            </View> */}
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
                    title={`${userInputInfo?.number > walletBalance ? currencyTypeSelect?.label + '余额不足' : '买入/做多'}`}
                    type="green"
                    isRounded
                    isDisabled={userInputInfo?.number > walletBalance}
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
                            value: '121.12 USD',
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
                                    ? calculateActualMargin(Number(userInputInfo.number || 0), 2)
                                          .actualMargin
                                    : '--') + ' USD',
                            size: 'sm',
                            weight: 'bold',
                        }}
                        // className="py-2"
                    />
                </View>
                <Button
                    title={`${userInputInfo?.number > walletBalance ? currencyTypeSelect?.label + '余额不足' : '卖出/做空'}`}
                    type="red"
                    isRounded
                    isDisabled={userInputInfo?.number > walletBalance}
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
                            value: '121.12 USD',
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
                                    ? calculateActualMargin(Number(userInputInfo.number || 0), 2)
                                          .actualMargin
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
            <TopTabs
                tabs={['我的持仓', '当前委托', '持仓历史', '历史成交', '资金费率']}
                topTabsText="text-[14px]"
            >
                <MyPosition
                    stopProfitRef={stopProfitRef}
                    closeThePositionRef={closeThePositionRef}
                    adjustMarginRef={adjustMarginRef}
                />
                <CurrentCommission />
                <ContractHoldingHistory />
                <HistoryTrade />
                <ContractMoneyRate />
            </TopTabs>
        </>
    )
}
