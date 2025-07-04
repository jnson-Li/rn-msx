import {
    View,
    Text,
    ScrollView,
    Pressable,
    TouchableOpacity,
    KeyboardAvoidingView,
} from 'react-native'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import TopTabs from '@/components/Toptabs'
import StepSelector from '@/components/StepSelector'
import Icon from '@/components/Icon'
import ButtonTabs from '@/components/ButtonTabs'
import SettingRow from '@/components/SettingRow'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import BottomCard from '@/components/BottomCard'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import { useCountDown } from '@/hooks/useCountDown'
import { useTranslation } from 'react-i18next'
import CrossChainBridge from '@/views/cross-chain-bridge'
import Button from '@/views/contract/components/button'
import DropdownMenu from '@/views/contract/components/dropdownmenu'

export default function ContractPage() {
    const bottomCardRef = useRef(null)
    const { t, i18n } = useTranslation()

    const closeThePositionRef = useRef(null) // 平仓
    const closeThePositionBuyRef = useRef(null) // 买入
    const closeThePositionSellRef = useRef(null) // 卖出
    const stopProfitRef = useRef(null) // 止盈止损

    const targetTime = useMemo(() => Date.now() + 18 * 60 * 60 * 1000 + 5 * 60 * 1000, [])
    const { days, hours, minutes, seconds } = useCountDown(targetTime)
    // console.log('days', days, hours, minutes, seconds)
    const [buyAndSell, setBuyAndSell] = useState(0) // 0 买入 1 卖出
    const [stopProfitNumber, setStopProfitNumber] = useState('') // 止盈价格
    const [stopLossNumber, setStopLossNumber] = useState('') // 止损价格
    const handlePressOpen = () => {
        bottomCardRef.current?.open()
    }
    //选择合约种类
    const contractList = Array.from({ length: 13 }, (_, index) => {
        return {
            id: index,
            upLeftContent: 'AAPL.d' + index,
            uprRightContent: '$0.12566',
            DownLeftContent: 'Apple Inc. - Dinari',
            DownRightContent: -7.42 + 0.1 * index,
        }
    })
    const [selectContractType, setSelectContractType] = useState(0)
    const [currentContractType, setCurrentContractType] = useState(contractList[0])

    useEffect(() => {
        setCurrentContractType(contractList[selectContractType])
    }, [selectContractType])

    const [closeThePositionNumber, setCloseThePositionNumber] = useState('')

    const currencyTypeOptions = [
        { key: 'AAPLE.D', label: 'AAPLE.D' },
        { key: 'USDT', label: 'USDT' },
    ]
    const options = [
        { key: 'nowPrice', label: '现价' },
        { key: 'marketPrice', label: '市价' },
    ]
    // 切换币种
    const [currencyTypeSelect, setCurrencyTypeSelect] = useState(currencyTypeOptions[0])
    const [currencyTypeNumber, setCurrencyTypeNumber] = useState('')
    // 委托类型
    const [entrustType, setEntrustType] = useState(options[0])
    // 是否到交易时间
    const isTradeTime = (time) => {
        // if (Date.now() > time)
        if (Date.now() > time) {
            return (
                <>
                    <View className="py-3">
                        {/* <Pressable className="bg-[--color-text-up] py-5 w-full px-3 items-center rounded-full">
                            <Text className="text-[--color-text-white] text-[16px] font-[500]">
                                买入/做多
                            </Text>
                        </Pressable> */}
                        <Button
                            title={buyAndSell === 0 ? '买入/做多' : '卖出/做空'}
                            type={buyAndSell === 0 ? 'green' : 'red'}
                            isRounded
                            fontColor="--color-text-white"
                            onPress={() => {
                                if (buyAndSell === 0) {
                                    closeThePositionBuyRef.current?.open()
                                }
                                if (buyAndSell === 1) {
                                    closeThePositionSellRef.current?.open()
                                }
                            }}
                        ></Button>
                    </View>
                </>
            )
        }
        return (
            <>
                <VStack className="my-[20px] pt-[8px] pb-[8px] px-3 rounded-[8px] bg-[--background-color-bg-tip]">
                    <VStack className="flex-row   gap-[8px]">
                        <View className="w-[16px] h-[16px] bg-[#febe55]  rounded-full">
                            <Text className="text-[--bg-color] leading-[16px] text-[14px] font-[500] text-center">
                                !
                            </Text>
                        </View>
                        <View className="flex-col mt-[-1px] items-start gap-[8px]">
                            <Text className="text-[--color-text] leading-[16px] text-[14px]  font-[500]">
                                非美国交易时段内
                            </Text>
                            <View className="flex-row items-center gap-[8px]">
                                <Text className="leading-[20px] text-[--color-text] text-[14px] font-[500] ">
                                    开盘倒计时:
                                </Text>
                                <View className="flex-row items-center gap-[4px]">
                                    <View className="bg-[--color-text] rounded-[6px] w-[26px] h-[20px] items-center justify-center flex">
                                        <Text className="text-[--bg-color] text-[14px] font-[500]">
                                            {hours}
                                        </Text>
                                    </View>
                                    <Text className="text-[18px] font-[600] text-[--color-text] relative -top-[1px]">
                                        :
                                    </Text>
                                    <View className="bg-[--color-text] rounded-[6px] w-[26px] h-[20px] items-center justify-center flex">
                                        <Text className="text-[--bg-color] text-[14px] font-[500]">
                                            {minutes}
                                        </Text>
                                    </View>
                                    <Text className="text-[18px] font-[600] text-[--color-text] relative -top-[1px]">
                                        :
                                    </Text>
                                    <View className="bg-[--color-text] rounded-[6px] w-[26px] h-[20px] items-center justify-center flex">
                                        <Text className="text-[--bg-color] text-[14px] font-[500]">
                                            {seconds}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                            <Text className="text-[--color-text] text-[12px] font-[400]">
                                下单的订单将在下一交易时段成交
                            </Text>
                        </View>
                    </VStack>
                </VStack>
                <VStack className="">
                    <Text className="text-[--color-text-weak] text-[12px]">
                        金额均基于当前市场状况估算
                    </Text>
                </VStack>
                <View className="py-3">
                    <Pressable className="bg-[--color-text] py-5 w-full px-3 items-center rounded-full">
                        <Text className="text-[--bg-color] text-[16px] font-[500]">连接钱包</Text>
                    </Pressable>
                </View>
            </>
        )
    }
    return (
        <>
            <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }}>
                <TopTabs
                    tabs={[
                        t('swaptrade_order_swap_trade_type_bridge'),
                        'STONKS100合约',
                        '代币合约',
                    ]}
                    topTabsText="text-[18px]"
                    className="w-full px-4"
                    initial={0}
                >
                    <CrossChainBridge />
                    <View className="flex-1 px-4">
                        <HStack className="items-center justify-between pb-4">
                            <HStack space="md" className="items-center justify-between">
                                <Pressable onPress={handlePressOpen}>
                                    <Icon size={24} color="--color-text" icon="&#xe605;" />
                                </Pressable>

                                <View>
                                    <View className="flex-row items-center">
                                        <Text className="text-[20px] font-bold text-[--color-text] px-2">
                                            {currentContractType.upLeftContent}
                                        </Text>
                                    </View>
                                    <View className="flex-row items-center">
                                        <Text className="px-2 text-[--color-text]">
                                            {currentContractType.DownLeftContent}
                                        </Text>
                                        <TouchableOpacity
                                            onPress={() => {
                                                useCopyToClipboard(
                                                    currentContractType.DownLeftContent,
                                                )
                                            }}
                                        >
                                            <Icon size={16} color="--color-text" icon="&#xe624;" />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </HStack>

                            <VStack className="items-end">
                                <Text className="text-[--color-text] text-[14px]">
                                    {currentContractType.uprRightContent}
                                </Text>
                                <Text className="text-[--color-text-down] text-[12px]">
                                    {currentContractType.DownRightContent}
                                </Text>
                            </VStack>
                        </HStack>
                        <TopTabs
                            tabs={['合约交易', '详情', '摘要', '关于']}
                            shouldAnimate={true}
                            topTabsText="text-[16px]"
                            initial={0}
                        >
                            <VStack>
                                <ButtonTabs
                                    options={['买入/做多', '卖出/做空']}
                                    initial={buyAndSell}
                                    type={buyAndSell === 0 ? 'green' : 'red'}
                                    onChange={(index) => {
                                        setBuyAndSell(index)
                                    }}
                                />
                                <TopTabs
                                    tabs={['限价', '市价']}
                                    topTabsText="text-[16px]"
                                    rightChildren={
                                        <View className="px-2 py-1 border border-[--color-background-primary100] rounded-[4]">
                                            <Text className="text-[--color-text] text-[14px]">
                                                全仓 1.1x
                                            </Text>
                                        </View>
                                    }
                                    initial={0}
                                >
                                    <VStack>
                                        <Text className="text-[--color-text-primary] text-[14px] font-[500]">
                                            价格 (USD)
                                        </Text>
                                        <VStack
                                            space="md"
                                            className="flex-row justify-between pt-3"
                                        >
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
                                                        // value={''}
                                                        placeholderTextColor="#afafaf"
                                                        onChangeText={(text) => {}}
                                                        className="text-[--color-text]"
                                                    />
                                                </Input>
                                            </View>
                                            <View className="bg-[--color-background-primary100]  rounded-[6]">
                                                <Text className="text-[--color-text] text-[14px] px-[16px] py-[12px]">
                                                    最新
                                                </Text>
                                            </View>
                                        </VStack>
                                        <HStack className="justify-between pt-5 pb-3">
                                            <Text className="text-[--color-text-subtle] text-[12px]">
                                                数量 (AAPLE.D)
                                            </Text>
                                            <VStack className="flex-row items-center">
                                                <Icon
                                                    size={12}
                                                    color="--color-text"
                                                    icon="&#xe653;"
                                                />
                                                <Text className="text-[--color-text] ml-2 font-[500] text-[12px]">
                                                    0 USD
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
                                                            // value={''}
                                                            placeholderTextColor="#afafaf"
                                                            placeholderStyle={{
                                                                color: 'red',
                                                            }}
                                                            onChangeText={(text) => {
                                                                setCurrencyTypeNumber(text)
                                                            }}
                                                            className="text-[--color-text] text-[14px] font-[500]"
                                                        />
                                                    </Input>
                                                    <DropdownMenu
                                                        trigger={({ ...props }) => (
                                                            <Pressable {...props}>
                                                                <View className="flex-row gap-[4px] items-center">
                                                                    <Text className="text-[--color-text]  text-[14px] font-[500]">
                                                                        {currencyTypeSelect.label}
                                                                    </Text>
                                                                    <Icon
                                                                        size={16}
                                                                        color="--color-text"
                                                                        icon="&#xe638;"
                                                                    />
                                                                </View>
                                                            </Pressable>
                                                        )}
                                                        placement="bottom"
                                                        className="bg-[--bg-color]"
                                                        options={currencyTypeOptions}
                                                        // defaultSelectedKey="AAPLE.D"
                                                        onSelect={(key, opction) => {
                                                            setCurrencyTypeSelect(opction)
                                                            // console.log('选中:', key, opction)
                                                        }}
                                                    />
                                                </View>
                                                {currencyTypeNumber && (
                                                    <Text className="text-[--color-text-subtle] text-[12px] font-[400]">
                                                        ${currencyTypeNumber}
                                                    </Text>
                                                )}
                                            </View>
                                        </VStack>
                                        <View className="w-full px-4">
                                            <StepSelector
                                                steps={['1%', '25%', '50%', '75%', '100%']}
                                                onStepChange={(index) =>
                                                    console.log('Selected step:', index)
                                                }
                                                onValueChange={(value) =>
                                                    console.log('Selected value:', value)
                                                }
                                            />
                                        </View>
                                        {/**** 是否到交易时间 1751423677919  targetTime */}
                                        {isTradeTime(1751423677919)}
                                        <TopTabs
                                            tabs={['我的持仓', '当前委托', '历史成交', '合约资产']}
                                            topTabsText="text-[14px]"
                                        >
                                            <View className="bg-[--color-background-primary50] p-[12px] rounded-[16px]">
                                                <View className="flex-row items-center gap-[8px] mb-[10px]">
                                                    <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-text-up] rounded-[4px]">
                                                        <Text className="text-[#fff] text-center text-[12px] font-[600]">
                                                            多
                                                        </Text>
                                                    </View>
                                                    <Text className="text-[--color-text] text-[14px] font-[500] ">
                                                        AAPLE.DUSD
                                                    </Text>
                                                    <Text className="text-[--color-text] text-[12px] font-[400] ">
                                                        永续
                                                    </Text>
                                                    <Text className="text-[--color-text-up] text-[14px] font-[500] ">
                                                        全仓3x
                                                    </Text>
                                                </View>
                                                <SettingRow
                                                    leftContent="未实现盈亏"
                                                    rightContent="回报率"
                                                    color="--color-text-subtle"
                                                    fontSize="14px"
                                                    fontWeight="400"
                                                    className="py-1"
                                                />
                                                <SettingRow
                                                    leftContent="-0.15"
                                                    rightContent="-8.91%"
                                                    color="--color-text-up"
                                                    fontSize="16px"
                                                    fontWeight="500"
                                                    className="py-1"
                                                />
                                                <SettingRow
                                                    leftContent="持仓数量 (AAPLE)"
                                                    rightContent="保证金"
                                                    color="--color-text-subtle"
                                                    fontSize="14px"
                                                    fontWeight="400"
                                                    className="py-1"
                                                />
                                                <SettingRow
                                                    leftContent="348.38"
                                                    rightContent="0.88888"
                                                    color="--color-text"
                                                    fontSize="14px"
                                                    fontWeight="500"
                                                    className="py-1"
                                                />
                                                <SettingRow
                                                    leftContent="开仓价格"
                                                    rightContent="保证金比率"
                                                    color="--color-text-subtle"
                                                    fontSize="14px"
                                                    fontWeight="400"
                                                    className="py-1"
                                                />
                                                <SettingRow
                                                    leftContent="0.1289"
                                                    color="--color-text"
                                                    rightContent={{
                                                        value: '0.01%',
                                                        color: '--color-text-up',
                                                        fontSize: '14px',
                                                        fontWeight: '500',
                                                    }}
                                                />
                                                <SettingRow
                                                    leftContent="标记价格"
                                                    rightContent="强平价格"
                                                    color="--color-text-subtle"
                                                    fontSize="14px"
                                                    fontWeight="400"
                                                    className="py-1"
                                                />
                                                <SettingRow
                                                    leftContent="0.80000"
                                                    rightContent="121.929"
                                                    color="--color-text"
                                                    fontSize="14px"
                                                    fontWeight="500"
                                                    className="py-1"
                                                />
                                                <HStack className="items-center justify-between pt-2">
                                                    <Pressable
                                                        onPress={() =>
                                                            stopProfitRef.current?.open()
                                                        }
                                                        className="w-[48%] bg-[--color-background-primary100] rounded-[8px] p-3"
                                                    >
                                                        <Text className="text-[--color-text] text-center text-[14px]">
                                                            止盈止损
                                                        </Text>
                                                    </Pressable>
                                                    <Pressable
                                                        onPress={() =>
                                                            closeThePositionRef.current?.open()
                                                        }
                                                        className="w-[48%] bg-[--color-background-primary100] rounded-[8px] p-3"
                                                    >
                                                        <Text className="text-[--color-text] text-center text-[14px]">
                                                            平仓
                                                        </Text>
                                                    </Pressable>
                                                </HStack>
                                            </View>
                                            <View>
                                                <View className="bg-[--color-background-primary50] p-[12px] rounded-[16px]">
                                                    <View className="flex-row items-center justify-between">
                                                        <View className="flex-row items-center gap-[8px] mb-[10px]">
                                                            <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-text-up] rounded-[4px]">
                                                                <Text className="text-[#fff] text-center text-[12px] font-[600]">
                                                                    开多
                                                                </Text>
                                                            </View>
                                                            <Text className="text-[--color-text] text-[14px] font-[500] ">
                                                                AAPLE.DUSD
                                                            </Text>
                                                            <Text className="text-[--color-text] text-[12px] font-[400] ">
                                                                永续
                                                            </Text>
                                                            <Text className="text-[--color-text-up] text-[14px] font-[500] ">
                                                                全仓3x
                                                            </Text>
                                                        </View>
                                                        <View className="pb-[2px] pt-[2px] px-3 bg-[--color-background-primary100] rounded-[4px]">
                                                            <Text className="text-[--color-text] text-[14px] font-[500] text-center">
                                                                撤单
                                                            </Text>
                                                        </View>
                                                    </View>
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '价格',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '121.929',
                                                            color: '--color-text',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '数量 (AAPLE)',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '121.929',
                                                            color: '--color-text',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '成交数量 (AAPLE)',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '1281',
                                                            color: '--color-text-up',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '类型',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '现价委托',
                                                            color: '--color-text',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '时间',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '02-16 15:15:22',
                                                            color: '--color-text',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                </View>
                                                <View className="bg-[--color-background-primary50] p-[12px] rounded-[16px] mt-[12px]">
                                                    <View className="flex-row items-center justify-between">
                                                        <View className="flex-row items-center gap-[8px] mb-[10px]">
                                                            <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-text-down] rounded-[4px]">
                                                                <Text className="text-[#fff] text-center text-[12px] font-[600]">
                                                                    开多
                                                                </Text>
                                                            </View>
                                                            <Text className="text-[--color-text] text-[14px] font-[500] ">
                                                                AAPLE.DUSD
                                                            </Text>
                                                            <Text className="text-[--color-text] text-[12px] font-[400] ">
                                                                永续
                                                            </Text>
                                                            <Text className="text-[--color-text-up] text-[14px] font-[500] ">
                                                                全仓3x
                                                            </Text>
                                                        </View>
                                                        <View className="pb-[2px] pt-[2px] px-3 bg-[--color-background-primary100] rounded-[4px]">
                                                            <Text className="text-[--color-text] text-[14px] font-[500] text-center">
                                                                撤单
                                                            </Text>
                                                        </View>
                                                    </View>
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '价格',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '121.929',
                                                            color: '--color-text',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '数量 (AAPLE)',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '121.929',
                                                            color: '--color-text',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '成交数量 (AAPLE)',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '1281',
                                                            color: '--color-text-up',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '类型',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '现价委托',
                                                            color: '--color-text',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '时间',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '02-16 15:15:22',
                                                            color: '--color-text',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                </View>
                                            </View>

                                            <View>
                                                <View className="bg-[--color-background-primary50] p-[12px] rounded-[16px]">
                                                    <View className="flex-row items-center gap-[8px] mb-[10px]">
                                                        <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-text-up] rounded-[4px]">
                                                            <Text className="text-[#fff] text-center text-[12px] font-[600]">
                                                                开多
                                                            </Text>
                                                        </View>
                                                        <Text className="text-[--color-text] text-[14px] font-[500] ">
                                                            AAPLE.DUSD
                                                        </Text>
                                                        <Text className="text-[--color-text] text-[12px] font-[400] ">
                                                            永续
                                                        </Text>
                                                        <Text className="text-[--color-text-up] text-[14px] font-[500] ">
                                                            全仓3x
                                                        </Text>
                                                    </View>
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '成交均价',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '121.929',
                                                            color: '--color-text',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '数量 (AAPLE)',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '121.929',
                                                            color: '--color-text',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '手续费',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '1281',
                                                            color: '--color-text',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '已实现盈亏',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '-3.94 USD',
                                                            color: '--color-text-down',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '时间',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '02-16 15:15:22',
                                                            color: '--color-text',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                </View>
                                                <View className="bg-[--color-background-primary50] p-[12px] rounded-[16px] mt-[12px]">
                                                    <View className="flex-row items-center gap-[8px] mb-[10px]">
                                                        <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-text-down] rounded-[4px]">
                                                            <Text className="text-[#fff] text-center text-[12px] font-[600]">
                                                                开多
                                                            </Text>
                                                        </View>
                                                        <Text className="text-[--color-text] text-[14px] font-[500] ">
                                                            AAPLE.DUSD
                                                        </Text>
                                                        <Text className="text-[--color-text] text-[12px] font-[400] ">
                                                            永续
                                                        </Text>
                                                        <Text className="text-[--color-text-up] text-[14px] font-[500] ">
                                                            全仓3x
                                                        </Text>
                                                    </View>
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '成交均价',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '121.929',
                                                            color: '--color-text',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '数量 (AAPLE)',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '121.929',
                                                            color: '--color-text',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '手续费',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '1281',
                                                            color: '--color-text',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '已实现盈亏',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '-3.94 USD',
                                                            color: '--color-text-down',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '时间',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '02-16 15:15:22',
                                                            color: '--color-text',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                </View>
                                            </View>
                                            <View>
                                                <View className="bg-[--color-background-primary50] p-[12px] rounded-[16px] mt-[12px]">
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '钱包余额',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '229.38 USD',
                                                            color: '--color-text',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '合约资产估值',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '21829.38 USD',
                                                            color: '--color-text',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                    <SettingRow
                                                        leftContent={{
                                                            value: '未实现盈亏',
                                                            color: '--color-text-weak',
                                                            fontSize: '14px',
                                                            fontWeight: '400',
                                                        }}
                                                        rightContent={{
                                                            value: '0.38 USD',
                                                            color: '--color-text',
                                                            fontSize: '14px',
                                                            fontWeight: '500',
                                                        }}
                                                        className="py-1"
                                                    />
                                                </View>
                                            </View>
                                        </TopTabs>
                                    </VStack>
                                    <Text>市价</Text>
                                </TopTabs>
                            </VStack>
                            <Text>详情</Text>
                            <Text>摘要</Text>
                            <Text>关于</Text>
                        </TopTabs>
                    </View>
                    <Text className="px-4">合约</Text>
                </TopTabs>
            </ScrollView>
            <BottomCard ref={bottomCardRef} snapPoints={['90%']}>
                <View className="px-3 pb-3 border-b border-[--color-background-primary100]">
                    <SettingRow
                        leftContent="STONKS100"
                        color="--color-text"
                        rightContent={{
                            icon: (
                                <Pressable onPress={() => bottomCardRef.current?.close()}>
                                    <Icon size={22} color="--color-text" icon="&#xe63e;" />
                                </Pressable>
                            ),
                        }}
                        fontSize="16px"
                        fontWeight="500"
                    />
                </View>
                <View className="px-3 mt-[20px] ">
                    <View className="py-2 bg-[--color-background-primary50] rounded-[8px]">
                        <Input
                            variant="outline"
                            size="md"
                            isDisabled={false}
                            isInvalid={false}
                            isReadOnly={false}
                            className="w-full border-0"
                        >
                            <Icon size={20} className="ml-4 text-[--color-text]" icon="&#xe620;" />

                            <InputField
                                placeholder="按名字或代码搜索"
                                className="text-[--color-text-subtle-weak]"
                            />
                        </Input>
                    </View>
                    <Text className="mt-[20px] mb-[8px] text-[--color-text] text-[12px] font-[500]">
                        选择合约种类
                    </Text>
                    {contractList.map((item, index) => {
                        return (
                            <Pressable
                                key={index.toString()}
                                onPress={() => {
                                    setSelectContractType(index)
                                    bottomCardRef.current?.close()
                                }}
                                className={`py-2.5 px-2 bg-[${index === selectContractType ? '--color-background-primary50' : ''}] ${index === selectContractType ? 'rounded-[8px]' : ''}`}
                            >
                                <SettingRow
                                    leftContent={item.upLeftContent}
                                    color="--color-text"
                                    rightContent={item.uprRightContent}
                                    fontSize="14px"
                                    fontWeight="500"
                                />
                                <SettingRow
                                    leftContent={{
                                        value: item.DownLeftContent,
                                        color: '--color-text-subtle',
                                    }}
                                    rightContent={{
                                        value: item.DownRightContent,
                                        color: '--color-text-down',
                                    }}
                                    fontSize="12px"
                                    fontWeight="400"
                                />
                            </Pressable>
                        )
                    })}
                </View>
            </BottomCard>

            <BottomCard ref={closeThePositionRef} snapPoints={['55%']}>
                <View>
                    <View className="px-3 pb-3 border-b border-[--color-background-primary100]">
                        <SettingRow
                            leftContent="平仓"
                            color="--color-text"
                            rightContent={{
                                icon: (
                                    <Pressable onPress={() => closeThePositionRef.current?.close()}>
                                        <Icon size={22} color="--color-text" icon="&#xe63e;" />
                                    </Pressable>
                                ),
                            }}
                            fontSize="16px"
                            fontWeight="500"
                        />
                    </View>

                    <View className="px-3 mt-[20px] flex-col gap-2">
                        <View className="flex-row items-center justify-between">
                            <View className="flex-row items-center gap-[8px]">
                                <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-text-up] rounded-[4px]">
                                    <Text className="text-[#fff] text-center text-[12px] font-[600]">
                                        多
                                    </Text>
                                </View>
                                <Text className="text-[--color-text] text-[14px] font-[500] leading-[20px] ">
                                    AAPLE.DUSD
                                </Text>
                                <Text className="text-[--color-text] text-[12px] font-[400] leading-[20px] ">
                                    永续
                                </Text>
                                <Text className="text-[--color-text-up] text-[14px] font-[500] leading-[20px] ">
                                    全仓3x
                                </Text>
                            </View>
                            <Text className="text-[--color-text-up] text-[16px] font-[500] leading-[20px] ">
                                +8.91%
                            </Text>
                        </View>
                        <View className="flex-row items-center justify-between">
                            <View className="flex-col w-[65%] gap-[8px]">
                                <Text className="text-[--color-text-subtle] text-[14px] font-[500]">
                                    价格(USD)
                                </Text>

                                <View className="p-[12px] bg-[--color-background-primary50] rounded-[5px]">
                                    <Input
                                        variant="outline"
                                        isDisabled={
                                            entrustType.key === 'marketPrice' ? true : false
                                        }
                                        isInvalid={false}
                                        isReadOnly={false}
                                        className="w-full border-0 h-[20px] ml-[-8px]"
                                    >
                                        <InputField
                                            placeholder={
                                                entrustType.key === 'marketPrice'
                                                    ? '市价'
                                                    : '输入平仓价格'
                                            }
                                            placeholderTextColor="#afafaf"
                                            className="text-[--color-text]"
                                        />
                                    </Input>
                                </View>
                            </View>
                            <View className="flex-col w-[30%] gap-[8px]">
                                <Text className="text-[--color-text-subtle] text-[14px] font-[500]">
                                    委托类型
                                </Text>
                                <DropdownMenu
                                    trigger={({ ...props }) => (
                                        <Pressable {...props}>
                                            <View className="flex-row items-center justify-between p-[12px] bg-[--color-background-primary50] rounded-[5px]">
                                                <Text className="text-[--color-text] leading-[16px] text-[14px] font-[500]">
                                                    {entrustType.label}
                                                </Text>
                                                <Icon
                                                    size={16}
                                                    color="--color-text"
                                                    icon="&#xe638;"
                                                />
                                            </View>
                                        </Pressable>
                                    )}
                                    placement="bottom left"
                                    className="bg-[--bg-color]"
                                    options={options}
                                    defaultSelectedKey="nowPrice"
                                    onSelect={(key, opction) => {
                                        setEntrustType(opction)
                                        // console.log('选中:', key, opction)
                                    }}
                                />
                            </View>
                        </View>

                        <Text className="text-[--color-text-subtle] text-[14px] font-[500]">
                            数量(USD)
                        </Text>
                        <View className="p-[12px] bg-[--color-background-primary50] rounded-[5px] flex-row items-center justify-between">
                            <Input
                                variant="outline"
                                isDisabled={false}
                                isInvalid={false}
                                isReadOnly={false}
                                className="w-full border-0 h-[20px] ml-[-8px] flex-1"
                            >
                                <InputField
                                    placeholder="输入数量"
                                    keyboardType="numeric"
                                    maxLength={11}
                                    value={closeThePositionNumber}
                                    placeholderTextColor="#afafaf"
                                    onChangeText={(text) => setCloseThePositionNumber(text)}
                                    className="text-[--color-text]"
                                />
                            </Input>
                            <Text className="text-[#4A99E9] text-[14px] font-[400]">全部</Text>
                        </View>
                    </View>
                    <View
                        className={`border-b border-[--color-background-primary100] mt-[20px] mb-[20px]`}
                    ></View>
                    <View className="px-3 mb-[20px] ">
                        <Button
                            title="确认"
                            type={closeThePositionNumber ? 'black' : 'disable'}
                            isRounded
                            isDisabled={closeThePositionNumber ? false : true}
                            fontColor={closeThePositionNumber ? '--bg-color' : '--color-text'}
                            onPress={() => {
                                // console.log('确认')
                                closeThePositionRef.current?.close()
                            }}
                        ></Button>
                    </View>
                </View>
            </BottomCard>

            <BottomCard ref={closeThePositionBuyRef} snapPoints={['45%']}>
                <View className="flex-col gap-[20px] px-3 mb-[20px]">
                    <SettingRow
                        leftContent="市价单买入"
                        color="--color-text"
                        rightContent={{
                            icon: (
                                <Pressable onPress={() => closeThePositionBuyRef.current?.close()}>
                                    <Icon size={22} color="--color-text" icon="&#xe63e;" />
                                </Pressable>
                            ),
                        }}
                        fontSize="16px"
                        fontWeight="500"
                    />
                    <View className="flex-row items-center gap-[8px]">
                        <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-text-up] rounded-[4px]">
                            <Text className="text-[#fff] text-center text-[12px] font-[600]">
                                多
                            </Text>
                        </View>
                        <Text className="text-[--color-text] text-[14px] font-[500] leading-[20px] ">
                            AAPLE.DUSD
                        </Text>
                        <Text className="text-[--color-text] text-[12px] font-[400] leading-[20px] ">
                            永续
                        </Text>
                        <Text className="text-[--color-text-up] text-[14px] font-[500] leading-[20px] ">
                            全仓3x
                        </Text>
                    </View>
                    <View className="flex-col gap-[8px]">
                        <SettingRow
                            leftContent={{
                                value: '价格',
                                color: '--color-text-subtle',
                            }}
                            rightContent={{
                                value: '市价',
                                color: '--color-text',
                                fontSize: '14px',
                                fontWeight: '700',
                            }}
                            fontSize="14px"
                            fontWeight="400"
                        />
                        <SettingRow
                            leftContent={{
                                value: '数量',
                                color: '--color-text-subtle',
                            }}
                            rightContent={{
                                value: '1 AAPLE.D',
                                color: '--color-text',
                                fontSize: '14px',
                                fontWeight: '500',
                            }}
                            fontSize="14px"
                            fontWeight="400"
                        />
                        <SettingRow
                            leftContent={{
                                value: '保证金',
                                color: '--color-text-subtle',
                            }}
                            rightContent={{
                                value: '0.5 USD',
                                color: '--color-text',
                                fontSize: '14px',
                                fontWeight: '500',
                            }}
                            fontSize="14px"
                            fontWeight="400"
                        />
                    </View>
                </View>
                <View className="px-3 border-t border-[--color-background-primary100] pt-[20px] ">
                    <Button
                        title="买入"
                        type="green"
                        isRounded
                        fontColor={'--color-text-white'}
                        onPress={() => {
                            closeThePositionBuyRef.current?.close()
                        }}
                    ></Button>
                </View>
            </BottomCard>

            <BottomCard ref={closeThePositionSellRef} snapPoints={['45%']}>
                <View className="flex-col gap-[20px] px-3 mb-[20px]">
                    <SettingRow
                        leftContent="市价单买入"
                        color="--color-text"
                        rightContent={{
                            icon: (
                                <Pressable onPress={() => closeThePositionSellRef.current?.close()}>
                                    <Icon size={22} color="--color-text" icon="&#xe63e;" />
                                </Pressable>
                            ),
                        }}
                        fontSize="16px"
                        fontWeight="500"
                    />
                    <View className="flex-row items-center gap-[8px]">
                        <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-text-up] rounded-[4px]">
                            <Text className="text-[#fff] text-center text-[12px] font-[600]">
                                多
                            </Text>
                        </View>
                        <Text className="text-[--color-text] text-[14px] font-[500] leading-[20px] ">
                            AAPLE.DUSD
                        </Text>
                        <Text className="text-[--color-text] text-[12px] font-[400] leading-[20px] ">
                            永续
                        </Text>
                        <Text className="text-[--color-text-up] text-[14px] font-[500] leading-[20px] ">
                            全仓3x
                        </Text>
                    </View>
                    <View className="flex-col gap-[8px]">
                        <SettingRow
                            leftContent={{
                                value: '价格',
                                color: '--color-text-subtle',
                            }}
                            rightContent={{
                                value: '市价',
                                color: '--color-text',
                                fontSize: '14px',
                                fontWeight: '700',
                            }}
                            fontSize="14px"
                            fontWeight="400"
                        />
                        <SettingRow
                            leftContent={{
                                value: '数量',
                                color: '--color-text-subtle',
                            }}
                            rightContent={{
                                value: '1 AAPLE.D',
                                color: '--color-text',
                                fontSize: '14px',
                                fontWeight: '500',
                            }}
                            fontSize="14px"
                            fontWeight="400"
                        />
                        <SettingRow
                            leftContent={{
                                value: '保证金',
                                color: '--color-text-subtle',
                            }}
                            rightContent={{
                                value: '0.5 USD',
                                color: '--color-text',
                                fontSize: '14px',
                                fontWeight: '500',
                            }}
                            fontSize="14px"
                            fontWeight="400"
                        />
                    </View>
                </View>
                <View className="px-3 border-t border-[--color-background-primary100] pt-[20px] ">
                    <Button
                        title="卖出"
                        type="red"
                        isRounded
                        fontColor={'--color-text-white'}
                        onPress={() => {
                            closeThePositionSellRef.current?.close()
                        }}
                    ></Button>
                </View>
            </BottomCard>
            {/* 止盈止损 */}
            <BottomCard ref={stopProfitRef} snapPoints={['65%']}>
                <View className="px-3 pb-3 ">
                    <View className="pb-[20px]">
                        <SettingRow
                            leftContent="止盈止损"
                            color="--color-text"
                            rightContent={{
                                icon: (
                                    <Pressable onPress={() => stopProfitRef.current?.close()}>
                                        <Icon size={22} color="--color-text" icon="&#xe63e;" />
                                    </Pressable>
                                ),
                            }}
                            fontSize="16px"
                            fontWeight="500"
                        />
                    </View>
                    <View className="flex-row pb-[20px] items-center gap-[8px]">
                        <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-text-up] rounded-[4px]">
                            <Text className="text-[#fff] text-center text-[12px] font-[600]">
                                多
                            </Text>
                        </View>
                        <Text className="text-[--color-text] text-[14px] font-[500] leading-[20px] ">
                            AAPLE.DUSD
                        </Text>
                        <Text className="text-[--color-text] text-[12px] font-[400] leading-[20px] ">
                            永续
                        </Text>
                        <Text className="text-[--color-text-up] text-[14px] font-[500] leading-[20px] ">
                            全仓3x
                        </Text>
                    </View>
                    <View className="flex-col gap-[8px] border-b border-[--color-background-primary100] pb-[20px]">
                        <SettingRow
                            leftContent={{
                                value: '开仓价格 (USD)',
                                color: '--color-text-subtle',
                            }}
                            rightContent={{
                                value: '227349.889',
                                color: '--color-text',
                                fontSize: '14px',
                                fontWeight: '500',
                            }}
                            fontSize="14px"
                            fontWeight="400"
                        />
                        <SettingRow
                            leftContent={{
                                value: '市价 (USD)',
                                color: '--color-text-subtle',
                            }}
                            rightContent={{
                                value: '221249.889',
                                color: '--color-text',
                                fontSize: '14px',
                                fontWeight: '500',
                            }}
                            fontSize="14px"
                            fontWeight="400"
                        />
                    </View>
                    <View className="mt-[20px]">
                        <View className="p-[12px] bg-[--color-background-primary50] rounded-[5px] flex-row items-center justify-between">
                            <Input
                                variant="outline"
                                isDisabled={false}
                                isInvalid={false}
                                isReadOnly={false}
                                className="w-full border-0 h-[20px] ml-[-8px] flex-1"
                            >
                                <InputField
                                    placeholder="止盈触发价格"
                                    keyboardType="numeric"
                                    maxLength={11}
                                    value={stopProfitNumber}
                                    placeholderTextColor="#afafaf"
                                    onChangeText={(text) => setStopProfitNumber(text)}
                                    className="text-[--color-text]"
                                />
                            </Input>
                            <Text className="text-[--color-text] text-[14px] font-[500]">USD</Text>
                        </View>

                        <Text className="text-[--color-text-subtle] text-[12px] font-[400] mt-[8px] ">
                            当价格达到
                            <Text
                                className={`${stopProfitNumber ? 'text-[--color-text] text-[12px] font-[500]' : ''} `}
                            >
                                {' '}
                                {stopProfitNumber ? stopProfitNumber : '--时'}
                            </Text>
                            ，将触发市价止盈委托平仓当前仓位，预期盈亏
                            <Text className="text-[--color-text-up] text-[12px] font-[500]">
                                --USD
                            </Text>
                        </Text>
                    </View>
                    <View className="mt-[20px] pb-[20px]">
                        <View className="p-[12px] bg-[--color-background-primary50] rounded-[5px] flex-row items-center justify-between">
                            <Input
                                variant="outline"
                                isDisabled={false}
                                isInvalid={false}
                                isReadOnly={false}
                                className="w-full border-0 h-[20px] ml-[-8px] flex-1"
                            >
                                <InputField
                                    placeholder="止损触发价格"
                                    keyboardType="numeric"
                                    maxLength={11}
                                    value={stopLossNumber}
                                    placeholderTextColor="#afafaf"
                                    onChangeText={(text) => setStopLossNumber(text)}
                                    className="text-[--color-text]"
                                />
                            </Input>
                            <Text className="text-[--color-text] text-[14px] font-[500]">USD</Text>
                        </View>

                        <Text className="text-[--color-text-subtle] text-[12px] font-[400] mt-[8px] ">
                            当价格达到
                            <Text
                                className={`${stopLossNumber ? 'text-[--color-text] text-[12px] font-[500]' : ''} `}
                            >
                                {' '}
                                {stopLossNumber ? stopLossNumber : '--时'}
                            </Text>
                            ，将触发市价止损委托平仓当前仓位，预期盈亏
                            <Text className="text-[--color-text-down] text-[12px] font-[500]">
                                --USD
                            </Text>
                        </Text>
                    </View>
                    <View className="px-3 border-t border-[--color-background-primary100] pt-[20px] ">
                        <Button
                            title="确认"
                            type={stopProfitNumber && stopLossNumber ? 'black' : 'disable'}
                            isDisabled={stopProfitNumber && stopLossNumber ? false : true}
                            isRounded
                            fontColor={
                                stopProfitNumber && stopLossNumber ? '--bg-color' : '--color-text'
                            }
                            onPress={() => {
                                stopProfitRef.current?.close()
                            }}
                        ></Button>
                    </View>
                </View>
            </BottomCard>
        </>
    )
}
