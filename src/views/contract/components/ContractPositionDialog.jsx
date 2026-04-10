import React, {
    forwardRef,
    useEffect,
    useMemo,
    useRef,
    useState,
    useCallback,
    useImperativeHandle,
    use,
} from 'react'
import Icon from '@/components/Icon'
import SettingRow from '@/components/SettingRow'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import { Pressable, Text, View, TouchableOpacity } from 'react-native'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import DropdownSelector from '@/components/DropdownSelector'
import { pubSub } from '@/views/contract/utils/pubsub'
import { useTranslation } from 'react-i18next'
import { formatDecimalInput } from '@/utils/utils'
import { useSelector, useDispatch } from 'react-redux'
import { truncateDecimals } from '@/utils/utils.js'
import { createStockContractOrder } from '@/api/contract.js'
import { useToast } from '@/hooks/useToast.jsx'
import StepSelector from '@/components/StepSelector'
import { scale, verticalScale } from '@/utils/size-matters'

const ContractPositionDialog = forwardRef((props, ref) => {
    const { t } = useTranslation()
    const options = [
        { key: 'marketPrice', label: t('swaptrade_modal_dialog_option_market') },
        { key: 'limitPrice', label: t('ok_component_okline_onchart_limit') },
    ]
    const [closePositionData, setClosePositionData] = useState({
        price: '',
        quantity: '',
    })
    // 委托类型
    const [entrustType, setEntrustType] = useState(options[0])
    const [currentPosition, setCurrentPosition] = useState({})
    const [realTimeMarkPrice, setRealTimeMarkPrice] = useState(0) // 实时标记价格
    const [positionNumber, setPositionNumber] = useState(0)
    const [inputSource, setInputSource] = useState('manual') // 'manual' 手动输入 或 'slider' 滑块触发
    const [subscribed, setSubscribed] = useState(null)
    const currentContract = useSelector((state) => state.contract.currentContract)
    const isManualInputRef = useRef(false)
    const bottomSheetRef = useRef(null)

    const toast = useToast()

    const calculateExpectedPnL = useMemo(() => {
        const avgPrice = parseFloat(currentPosition.avgPrice)
        const usedMargin = parseFloat(currentPosition.posMargin)
        const totalVolume = parseFloat(currentPosition.nowVolTotal)
        const currentTotalAmount = parseFloat(currentPosition.nowAmtTotal)
        const isLong = currentPosition.longFlag === 1

        // 1. 获取平仓价格
        let closePrice
        if (entrustType.key === 'limitPrice') {
            // 限价单:使用用户输入的价格
            closePrice = parseFloat(closePositionData.price)
        } else {
            // 市价单:使用实时标记价格
            closePrice = realTimeMarkPrice
        }

        // 2. 获取平仓数量
        const inputAmount = parseFloat(closePositionData.quantity) // 用户输入的金额
        // 计算平仓比例，并限制在 0~1 之间，避免精度问题导致“差一点点”
        let closeRatio = currentTotalAmount > 0 ? inputAmount / currentTotalAmount : 0
        // 如果非常接近 1，当成 1 处理
        if (closeRatio > 0.999999) {
            closeRatio = 1
        } else if (closeRatio < 0) {
            closeRatio = 0
        }
        // 基于比例计算实际平仓数量
        const closeQuantity = totalVolume * closeRatio

        // 回报率 ---- 总持仓的回报率
        const currentPriceDiff = isLong
            ? realTimeMarkPrice - avgPrice
            : avgPrice - realTimeMarkPrice

        // 总持仓的当前盈亏 = 价格差 × 总持仓数量
        const totalCurrentPnL = currentPriceDiff * totalVolume

        // 总持仓的回报率 = 总盈亏 / 总保证金
        const returnRate = usedMargin > 0 ? (totalCurrentPnL / usedMargin) * 100 : 0

        // console.log('returnRate', returnRate);

        // 3. 验证数据有效性
        if (
            !closePrice ||
            !closeQuantity ||
            isNaN(closePrice) ||
            isNaN(closeQuantity) ||
            !currentPosition.avgPrice
        ) {
            return {
                pnl: 0,
                rateReturn: Number(returnRate.toFixed(2)),
                isValid: false,
            }
        }

        // 4.计算预期盈亏 = 价格差 × 平仓数量
        const priceDiff = isLong ? closePrice - avgPrice : avgPrice - closePrice
        const expectedPnL = priceDiff * closeQuantity

        console.log(
            'usedMargin',
            usedMargin,
            'priceDiff',
            priceDiff,
            'closeQuantity',
            closeQuantity,
            'expectedPnL',
            expectedPnL,
            'returnRate',
            returnRate,
        )
        return {
            pnl: truncateDecimals(expectedPnL, 2),
            rateReturn: Number(returnRate.toFixed(2)),
            isValid: true,
        }
    }, [
        entrustType.key,
        closePositionData.price,
        closePositionData.quantity,
        realTimeMarkPrice,
        currentPosition.avgPrice,
        currentPosition.posMargin,
        currentPosition.longFlag,
    ])

    useEffect(() => {
        if (entrustType.key === 'limitPrice' && realTimeMarkPrice) {
            // 只在切换到限价模式时,或者当前 closePrice 为空时才设置
            setClosePositionData((prev) => {
                // 如果已经有用户输入的价格,就不覆盖
                if (prev.price) {
                    return prev
                }

                return {
                    ...prev,
                    price: String(realTimeMarkPrice),
                }
            })
        }
    }, [entrustType.key])

    // 监听滑块变化
    useEffect(() => {
        if (isManualInputRef.current) {
            isManualInputRef.current = false // 重置标记
            return
        }
        if (currentPosition.nowAmtTotal) {
            setInputSource('slider') // 标记为滑块触发

            const calculatedAmount =
                (parseFloat(currentPosition.nowAmtTotal) * positionNumber) / 100
            const formattedAmount = formatDecimalInput(String(calculatedAmount), 4)

            console.log('formattedAmount', formattedAmount)

            setClosePositionData((prev) => ({
                ...prev,
                quantity: formattedAmount,
            }))
        }
    }, [positionNumber, currentPosition.nowAmtTotal])

    const numbersteps = useMemo(() => [0, 25, 50, 75, 100], [])

    // 计算显示文本 - 只在滑块触发时显示百分比
    const getDisplayText = () => {
        const currentAmount = closePositionData.quantity

        if (!currentAmount) {
            return ''
        }

        // 如果是滑块触发,显示百分比格式
        if (inputSource === 'slider' && currentPosition.nowAmtTotal) {
            const amount = parseFloat(currentAmount)
            const total = parseFloat(currentPosition.nowAmtTotal)

            if (!isNaN(amount) && !isNaN(total) && total > 0) {
                const percentage = ((amount / total) * 100).toFixed(2)
                return `${percentage}% (≈${amount})`
            }
        }

        // 否则直接返回数字
        return currentAmount
    }

    // 输入框变化 - 手动输入
    const handleQuantityChange = (text) => {
        // 标记为手动输入
        setInputSource('manual')
        isManualInputRef.current = true // 标记接下来的滑块变化不要触发

        let formattedText = formatDecimalInput(text, 4)

        // 检查最大值
        const inputAmount = parseFloat(formattedText)
        const maxAmount = parseFloat(currentPosition.nowAmtTotal)

        if (!isNaN(inputAmount) && !isNaN(maxAmount) && inputAmount > maxAmount) {
            formattedText = String(maxAmount)
        }

        setClosePositionData((prev) => ({
            ...prev,
            quantity: formattedText,
        }))

        // 同步滑块位置
        if (formattedText && maxAmount > 0) {
            const newPercentage = Math.min(
                Math.round((parseFloat(formattedText) / maxAmount) * 100),
                100,
            )
            setPositionNumber(newPercentage)
        } else {
            setPositionNumber(0)
        }
    }

    // 点击"全部"按钮
    const handleMaxAmount = () => {
        setInputSource('manual') // 标记为手动触发
        isManualInputRef.current = true // 标记接下来的滑块变化不要触发

        setClosePositionData((prev) => ({
            ...prev,
            quantity: String(truncateDecimals(currentPosition.nowAmtTotal, 4)),
        }))
        setPositionNumber(100)
    }

    const handleBottomChanges = useCallback((visible) => {
        if (visible) {
            // 更新价格，保留已有数量
            // setClosePositionData((prev) => ({
            //     closePrice: currentPosition.markPrice || '',
            //     closeQuantity: prev.closeQuantity || '',
            // }))
        } else {
            // 重置所有状态
            setClosePositionData({
                price: '',
                quantity: '',
            })
            setPositionNumber(0)
            setInputSource('manual') // 重置输入来源
            setEntrustType(options[0]) // 重置委托类型
            setRealTimeMarkPrice(0) // 重置实时标记价格
            subscribed && subscribed() // 取消订阅
        }
    }, [])

    const clickPositionButton = () => {
        const inputAmount = parseFloat(closePositionData.quantity) // 用户输入的金额
        const totalVolume = parseFloat(currentPosition.nowVolTotal) // 总持仓数量
        const currentTotalAmount = totalVolume * realTimeMarkPrice // 当前总金额

        // 计算平仓比例，并限制在 0~1 之间，避免精度问题导致“差一点点”
        let closeRatio = currentTotalAmount > 0 ? inputAmount / currentTotalAmount : 0
        if (closeRatio > 0.999999) {
            closeRatio = 1
        } else if (closeRatio < 0) {
            closeRatio = 0
        }

        //  实际平仓数量 = 总持仓数量 × 平仓比例
        const closeQuantity = totalVolume * closeRatio

        let params = {
            symbol: currentPosition?.symbol,
            posId: currentPosition?.id,
            orderType: entrustType.key === 'limitPrice' ? 1 : 2, // 1 限价 2 市价
            openType: 2, // 1 开仓 2 平仓
            side: currentPosition.longFlag,
            vol: closeQuantity,
            coType: currentPosition.coType,
        }

        console.log('params', params)
        if (entrustType.key === 'limitPrice') params.price = closePositionData.price
        createStockContractOrder(params)
            .then((res) => {
                if (entrustType.key === 'limitPrice') {
                    toast.show({
                        message: t('stonks_order_placed'),
                        type: 'success',
                        // duration: 2000,
                        // position: 'top',
                        // offset: -80,
                    })
                    currentPosition.stopProfitOnChange && currentPosition.stopProfitOnChange() // 刷新当前委托
                } else {
                    toast.show({
                        message: t('stonks_closing_successful'),
                        type: 'success',
                        // duration: 2000,
                        // position: 'top',
                        // offset: -80,
                    })
                }
            })
            .catch(() => {
                toast.show({
                    message: '平仓失败',
                    // type: 'error',
                    // duration: 2000,
                    // position: 'top',
                    // offset: -80,
                })
            })
            .finally(() => {
                setClosePositionData(() => {
                    return {
                        ...closePositionData,
                        price: '',
                    }
                })
                bottomSheetRef.current?.close()
            })
    }

    useImperativeHandle(ref, () => ({
        open: (data, stopProfitOnChange) => {
            setCurrentPosition({ ...data, stopProfitOnChange: stopProfitOnChange }) // 更新当前数据
            // 初始化实时价格
            setRealTimeMarkPrice(parseFloat(data.markPrice) || 0)

            const unsubscribe = pubSub.subscribe('RealTimeData', (realTimeData) => {
                if (realTimeData && realTimeData.mark_prices[data.symbol]) {
                    const newMarkPrice = parseFloat(realTimeData.mark_prices[data.symbol])
                    // console.log('newMarkPrice', newMarkPrice)
                    // 只更新实时标记价格
                    setRealTimeMarkPrice(newMarkPrice)
                }
            })
            setSubscribed(() => unsubscribe)
            bottomSheetRef.current?.open()
        },
    }))

    const isButtonEnabled =
        entrustType.key === 'limitPrice'
            ? closePositionData.price && closePositionData.quantity // 限价:两个都要有
            : closePositionData.quantity // 市价:只要数量

    return (
        <BottomCard ref={bottomSheetRef} snapPoints={['70%']} handleChanges={handleBottomChanges}>
            <View>
                {/* <Text className="text-[--color-text] text-[12px] font-[400] leading-[20px] ">{pnlInfo?.pnl} {pnlInfo?.rateReturn}</Text> */}
                <View className="px-3 pb-3 border-b border-[--color-background-primary100]">
                    <SettingRow
                        leftContent={{
                            value: t('trade_stop_order_chart_tp_sl_hover_close'),
                            size: 'lg',
                            weight: 'bold',
                        }}
                        rightContent={{
                            icon: (
                                <Pressable onPress={() => bottomSheetRef.current?.close()}>
                                    <Icon size={scale(22)} color="--color-text" icon="&#xe63e;" />
                                </Pressable>
                            ),
                        }}
                    />
                </View>

                <View className="px-3 mt-[20px] flex-col gap-2">
                    <View className="flex-row items-center justify-between">
                        <View className="flex-row items-center gap-[8px]">
                            <View
                                className={`pb-[2px] pt-[1px] px-[4px] bg-[${currentPosition.longFlag === 1 ? '--color-text-up' : '--color-text-down'}] rounded-[4px]`}
                            >
                                <Text className="text-[#fff] text-center text-[12px] font-[600]">
                                    {currentPosition.longFlag == 1
                                        ? `${t('stonks_open_long')}`
                                        : `${t('stonks_open_short')}`}
                                </Text>
                            </View>
                            <Text className="text-[--color-text] text-[14px] font-[500] leading-[20px] ">
                                {currentPosition.coType === 1
                                    ? currentPosition.symbol + 'USDT'
                                    : currentPosition.symbol}
                            </Text>
                            <Text className="text-[--color-text] text-[12px] font-[400] leading-[20px] ">
                                {t('commonall_filter_dropdown_perpetual')}
                            </Text>
                            <Text
                                className={`text-[${currentPosition.longFlag === 1 ? '--color-text-up' : '--color-text-down'}] text-[14px] font-[500] leading-[20px] `}
                            >
                                {currentPosition.marginMode === 1
                                    ? t('trade_charts_subtitle_riskreward_crossposition')
                                    : t('trade_charts_subtitle_riskreward_isoposition')}
                                {currentPosition.leverage + 'X'}
                            </Text>
                        </View>
                        {/* ✅ 显示预期回报率 */}
                        <Text
                            className={`text-[${calculateExpectedPnL.rateReturn > 0 ? '--color-text-up' : '--color-text-down'}] text-[16px] font-[500] leading-[20px] `}
                        >
                            {calculateExpectedPnL.rateReturn < 0
                                ? '-' + Math.abs(calculateExpectedPnL.rateReturn) + '%'
                                : calculateExpectedPnL.rateReturn > 0
                                  ? '+' + calculateExpectedPnL.rateReturn + '%'
                                  : '0%'}
                        </Text>
                    </View>
                    <View className="flex-row items-center justify-between">
                        <View className="flex-col w-[65%] gap-[8px]">
                            <Text className="text-[--color-text-subtle] text-[14px] font-[500]">
                                {t('investment_price')}(USD)
                            </Text>

                            <View className="p-[12px] bg-[--color-background-primary50] h-12 rounded-[5px]">
                                {entrustType.key === 'limitPrice' && (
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
                                            placeholder={'输入金额'}
                                            keyboardType="numeric"
                                            maxLength={15}
                                            placeholderTextColor="#afafaf"
                                            className="text-[--color-text]"
                                            value={closePositionData.price}
                                            onChangeText={(text) => {
                                                setClosePositionData((prev) => ({
                                                    ...prev,
                                                    price: formatDecimalInput(
                                                        text,
                                                        currentContract?.pricePrecision,
                                                    ),
                                                }))
                                            }}
                                        />
                                    </Input>
                                )}

                                {entrustType.key === 'marketPrice' && (
                                    <Text className="text-[--color-text-subtle] text-[14px] font-[400] text-center">
                                        {t('swaptrade_modal_dialog_option_market')}
                                    </Text>
                                )}
                            </View>
                        </View>
                        <View className="flex-col w-[30%] gap-[8px]">
                            <Text className="text-[--color-text-subtle] text-[14px] font-[500]">
                                {t('stonks_order_type')}
                            </Text>
                            <DropdownSelector
                                renderTrigger={() => (
                                    <View className="flex-row items-center justify-between p-[12px] bg-[--color-background-primary50] rounded-[5px] h-12">
                                        <Text className="text-[--color-text] leading-[16px] text-[14px] font-[500]">
                                            {entrustType.label}
                                        </Text>
                                        <Icon
                                            size={scale(16)}
                                            color="--color-text"
                                            icon="&#xe638;"
                                        />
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
                                    top: 40,
                                    left: 0,
                                    minWidth: 70,
                                }}
                                options={options}
                                defaultSelectedKey={entrustType.key}
                                onSelect={(opction) => {
                                    setEntrustType(opction)
                                    // console.log('选中:', key, opction)
                                }}
                            />
                        </View>
                    </View>

                    {/* <Text className="text-[--color-text-subtle] text-[14px] font-[500]">
                        数量(USD)
                    </Text> */}
                    <HStack className="justify-between">
                        <Text className="text-[--color-text-subtle] text-[14px]">
                            {t('swaptrade_input_placeholder_label_amount')} (USD)
                        </Text>
                        <VStack className="flex-row items-center">
                            <Icon size={scale(14)} color="--color-text" icon="&#xe653;" />
                            <Text className="text-[--color-text] ml-1 font-[500] text-[12px] leading-[14px]">
                                {truncateDecimals(currentPosition.nowAmtTotal, 4)}{' '}
                                {t('commonall_enterfield_btn_max')}
                            </Text>
                        </VStack>
                    </HStack>
                    <View className="p-[12px] bg-[--color-background-primary50] rounded-[5px] flex-row items-center justify-between">
                        <Input
                            variant="outline"
                            isDisabled={false}
                            isInvalid={false}
                            isReadOnly={false}
                            className="w-full border-0 h-[20px] ml-[-8px] flex-1"
                        >
                            <InputField
                                placeholder={
                                    t('commonall_enterfield_text_please_enter') +
                                    t('commonall_enterfield_text_amount_ccy')
                                }
                                keyboardType="numeric"
                                // maxLength={11}
                                value={getDisplayText()}
                                placeholderTextColor="#afafaf"
                                onChangeText={handleQuantityChange}
                                className="text-[--color-text]"
                            />
                        </Input>
                        <TouchableOpacity onPress={handleMaxAmount}>
                            <Text className="text-[#4A99E9] text-[14px] font-[400]">
                                {' '}
                                {t('commonall_column_tab_all')}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
                <View className="px-4 mb-[30px] mt-[10px]">
                    <StepSelector
                        steps={numbersteps}
                        value={positionNumber}
                        onValueChange={setPositionNumber}
                        customSymbol="%"
                    />
                    {/* ✅ 显示预期盈亏 */}

                    <View className="flex-row items-center justify-between pt-3">
                        <Text className="text-[--color-text-subtle] text-[14px] font-[400]">
                            {t('stonks_pnL_estimated')}
                        </Text>
                        <Text
                            className={`text-[${calculateExpectedPnL.pnl > 0 ? '--color-text-up' : calculateExpectedPnL.pnl === 0 ? '--color-text-subtle' : '--color-text-down'}] text-[14px] font-[600]`}
                        >
                            {calculateExpectedPnL.pnl > 0 ? '+' : ''}
                            {calculateExpectedPnL.pnl} USD
                        </Text>
                    </View>
                </View>
                <View
                    className={`border-b border-[--color-background-primary100] mt-[20px] mb-[20px]`}
                ></View>
                <View className="px-3 mb-[20px] ">
                    <Button
                        title={t('commonall_filter_btn_apply')}
                        type={isButtonEnabled ? 'black' : 'disable'}
                        isRounded
                        isDisabled={!isButtonEnabled}
                        fontColor={'#000000'}
                        style={
                            isButtonEnabled
                                ? {
                                      backgroundColor: '#BCFF2F',
                                  }
                                : undefined
                        }
                        onPress={clickPositionButton}
                    ></Button>
                </View>
            </View>
        </BottomCard>
    )
})

export default ContractPositionDialog
