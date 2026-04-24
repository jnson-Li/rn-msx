import React, {
    forwardRef,
    useEffect,
    useMemo,
    useRef,
    useState,
    useCallback,
    useImperativeHandle,
} from 'react'
import AppText, { useAppFontStyle } from '@/components/AppText'
import Icon from '@/components/Icon'
import SettingRow from '@/components/SettingRow'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import { Pressable, View, TouchableOpacity, TouchableWithoutFeedback, Keyboard } from 'react-native'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import DropdownSelector from '@/components/DropdownSelector'
import { pubSub } from '@/views/contract/utils/pubsub'
import { useTranslation } from 'react-i18next'
import { formatDecimalInput } from '@/utils/utils'
import { useSelector } from 'react-redux'
import { truncateDecimals } from '@/utils/utils.js'
import { createStockContractOrder } from '@/api/contract.js'
import { useToast } from '@/hooks/useToast.jsx'
import StepSelector from '@/components/StepSelector'
import { proportStyles } from '@/styles/proportStyles'

const ContractPositionDialog = forwardRef((props, ref) => {
    const { t } = useTranslation()
    const options = useMemo(
        () => [
            { key: 'marketPrice', label: t('swaptrade_modal_dialog_option_market') },
            { key: 'limitPrice', label: t('ok_component_okline_onchart_limit') },
        ],
        [t],
    )
    const [closePositionData, setClosePositionData] = useState({
        price: '',
        quantity: '',
    })
    const inputFontStyle = useAppFontStyle({
        fontFamily: 'regular',
        useFontForAllLanguages: true,
    })
    // 委托类型只保存 key，label 根据当前语言从 options 中实时获取
    const [entrustTypeKey, setEntrustTypeKey] = useState('marketPrice')
    const entrustType = useMemo(
        () => options.find((item) => item.key === entrustTypeKey) || options[0],
        [entrustTypeKey, options],
    )
    const [currentPosition, setCurrentPosition] = useState({})
    const [realTimeMarkPrice, setRealTimeMarkPrice] = useState(0) // 实时标记价格
    const [positionNumber, setPositionNumber] = useState(0)
    const [inputSource, setInputSource] = useState('manual') // 'manual' 手动输入 或 'slider' 滑块触发
    const subscribedRef = useRef(null)
    const currentContract = useSelector((state) => state.contract.currentContract)
    const isManualInputRef = useRef(false)
    const clearQuantityOnNextChangeRef = useRef(false) //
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
    //
    const handleQuantityFocus = useCallback(() => {
        // 滑块选择后输入框会展示“百分比 + 数量”；聚焦编辑时改为和余额展示一致的真实金额。
        if (inputSource === 'slider') {
            setInputSource('manual')
            isManualInputRef.current = true
            setClosePositionData((prev) => ({
                ...prev,
                quantity: String(truncateDecimals(currentPosition.nowAmtTotal, 4)),
            }))
            setPositionNumber(100)
        }
    }, [currentPosition.nowAmtTotal, inputSource])

    const clearQuantityInput = useCallback(() => {
        setInputSource('manual')
        isManualInputRef.current = true
        setClosePositionData((prev) => ({
            ...prev,
            quantity: '',
        }))
        setPositionNumber(0)
    }, [])

    const handleQuantityKeyPress = useCallback(
        ({ nativeEvent }) => {
            if (nativeEvent?.key !== 'Backspace') return
            clearQuantityOnNextChangeRef.current = true
            clearQuantityInput()
        },
        [clearQuantityInput],
    )

    // 输入框变化 - 手动输入
    const handleQuantityChange = (text) => {
        if (clearQuantityOnNextChangeRef.current) {
            clearQuantityOnNextChangeRef.current = false
            clearQuantityInput()
            return
        }
        //

        // 标记为手动输入
        setInputSource('manual')
        isManualInputRef.current = true // 标记接下来的滑块变化不要触发

        let formattedText = formatDecimalInput(text, 4)

        // 检查最大值
        const inputAmount = parseFloat(formattedText)
        const maxAmount = parseFloat(currentPosition.nowAmtTotal)

        if (!isNaN(inputAmount) && !isNaN(maxAmount) && inputAmount > maxAmount) {
            formattedText = String(truncateDecimals(currentPosition.nowAmtTotal, 4))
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

    // 组件卸载时清理订阅
    useEffect(() => {
        return () => {
            subscribedRef.current?.()
            subscribedRef.current = null
        }
    }, [])

    const handleBottomChanges = useCallback((visible) => {
        if (visible) {
            // 更新价格，保留已有数量
        } else {
            // 重置所有状态
            setClosePositionData({
                price: '',
                quantity: '',
            })
            setPositionNumber(0)
            setInputSource('manual') // 重置输入来源
            setEntrustTypeKey('marketPrice') // 重置委托类型
            setRealTimeMarkPrice(0) // 重置实时标记价格
            subscribedRef.current?.() // 取消订阅
            subscribedRef.current = null
        }
    }, [])

    const clickPositionButton = () => {
        // const inputAmount = parseFloat(closePositionData.quantity) // 用户输入的金额
        // const totalVolume = parseFloat(currentPosition.nowVolTotal) // 总持仓数量
        // const currentTotalAmount = totalVolume * realTimeMarkPrice // 当前总金额

        // // 计算平仓比例，并限制在 0~1 之间，避免精度问题导致“差一点点”
        // let closeRatio = currentTotalAmount > 0 ? inputAmount / currentTotalAmount : 0
        // if (closeRatio > 0.999999) {
        //     closeRatio = 1
        // } else if (closeRatio < 0) {
        //     closeRatio = 0
        // }

        // //  实际平仓数量 = 总持仓数量 × 平仓比例
        // const closeQuantity = totalVolume * closeRatio
        const inputAmount = Number(closePositionData.quantity)
        const totalVolume = currentPosition.nowVolTotal
        const maxAmount = Number(currentPosition.nowAmtTotal)

        const orderPrice =
            entrustType.key === 'limitPrice'
                ? Number(closePositionData.price)
                : Number(realTimeMarkPrice)

        const isCloseAll = positionNumber === 100 || inputAmount >= maxAmount * 0.9999

        const closeQuantity = isCloseAll
            ? totalVolume
            : orderPrice > 0
              ? inputAmount / orderPrice
              : 0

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
                    currentPosition.stopProfitOnChange && currentPosition.stopProfitOnChange()
                } else {
                    toast.show({
                        message: t('stonks_closing_successful'),
                        type: 'success',
                        // duration: 2000,
                        // position: 'top',
                        // offset: -80,
                    })
                    currentPosition.stopProfitOnChange && currentPosition.stopProfitOnChange()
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

            // 先取消上一次订阅，避免重复订阅叠加
            subscribedRef.current?.()
            const unsubscribe = pubSub.subscribe('RealTimeData', (realTimeData) => {
                if (realTimeData && realTimeData.mark_prices[data.symbol]) {
                    const newMarkPrice = parseFloat(realTimeData.mark_prices[data.symbol])
                    // 只更新实时标记价格
                    setRealTimeMarkPrice(newMarkPrice)
                }
            })
            subscribedRef.current = unsubscribe
            bottomSheetRef.current?.open()
        },
    }))

    const isButtonEnabled =
        entrustType.key === 'limitPrice'
            ? closePositionData.price && closePositionData.quantity // 限价:两个都要有
            : closePositionData.quantity // 市价:只要数量

    return (
        <BottomCard ref={bottomSheetRef} handleChanges={handleBottomChanges}>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <View>
                    {/* <AppText fontFamily="medium" className="text-[--color-text] text-[12px] font-[400] leading-[20px] " useFontForAllLanguages>{pnlInfo?.pnl} {pnlInfo?.rateReturn}</AppText> */}
                    <View
                        className="border-b border-[--color-background-primary100]"
                        style={proportStyles.pb12}
                    >
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text]"
                            style={[proportStyles.fs16, { fontWeight: '600' }]}
                        >
                            {t('trade_stop_order_chart_tp_sl_hover_close')}
                        </AppText>
                    </View>

                    <View className="flex-col" style={[proportStyles.mt20, proportStyles.gap8]}>
                        <View className="flex-row items-center justify-between">
                            <View className="flex-row items-center" style={proportStyles.gap8}>
                                <View
                                    className={`bg-[${currentPosition.longFlag === 1 ? '--color-text-up' : '--color-text-down'}]`}
                                    style={[
                                        proportStyles.pb2,
                                        proportStyles.pt1,
                                        proportStyles.ph4,
                                        proportStyles.br4,
                                    ]}
                                >
                                    <AppText
                                        fontFamily="medium"
                                        className="text-[#fff] text-center font-[600]"
                                        style={proportStyles.fs12}
                                    >
                                        {currentPosition.longFlag == 1
                                            ? `${t('stonks_open_long')}`
                                            : `${t('stonks_open_short')}`}
                                    </AppText>
                                </View>
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text] font-[500]"
                                    style={[proportStyles.fs14, proportStyles.lh20]}
                                >
                                    {currentPosition.coType === 1
                                        ? currentPosition.symbol + 'USDT'
                                        : currentPosition.symbol}
                                </AppText>
                                <View
                                    style={[
                                        proportStyles.pv2,
                                        proportStyles.ph6,
                                        proportStyles.br4,
                                    ]}
                                    className="bg-[--color-bg-perpetual-t16]"
                                >
                                    <AppText
                                        fontFamily="medium"
                                        className="text-[--color-text-perpetual] text-center font-[400]"
                                        style={proportStyles.fs12}
                                    >
                                        {t('trade_pricelist_subtab_perpetual')}
                                    </AppText>
                                </View>
                                <View
                                    style={[
                                        proportStyles.ph6,
                                        proportStyles.pv2,
                                        proportStyles.br4,
                                    ]}
                                    className={`${currentPosition.longFlag === 1 ? 'bg-[--color-bg-green-t12]' : 'bg-[--color-bg-orange-t12]'}`}
                                >
                                    <AppText
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                        style={proportStyles.fontSize12}
                                        className={`text-[${currentPosition.longFlag === 1 ? '--color-text-up' : '--color-text-down'}] font-[500]`}
                                    >
                                        {currentPosition.marginMode === 1
                                            ? t('trade_charts_subtitle_riskreward_crossposition')
                                            : t('trade_charts_subtitle_riskreward_isoposition')}
                                        {currentPosition.leverage + 'X'}
                                    </AppText>
                                </View>
                                {/* <AppText fontFamily="medium"
                                className={`text-[${currentPosition.longFlag === 1 ? '--color-text-up' : '--color-text-down'}] font-[500]`}
                                style={[proportStyles.fs14, proportStyles.lh20]}
                            >
                                {currentPosition.marginMode === 1
                                    ? t('trade_charts_subtitle_riskreward_crossposition')
                                    : t('trade_charts_subtitle_riskreward_isoposition')}
                                {currentPosition.leverage + 'X'}
                            </AppText> */}
                            </View>
                            {/* ✅ 显示预期回报率 */}
                            <AppText
                                fontFamily="medium"
                                useFontForAllLanguages
                                className={`text-[${calculateExpectedPnL.rateReturn > 0 ? '--color-text-up' : '--color-text-down'}] font-[500]`}
                                style={[proportStyles.fs16, proportStyles.lh20]}
                            >
                                {calculateExpectedPnL.rateReturn < 0
                                    ? '-' + Math.abs(calculateExpectedPnL.rateReturn) + '%'
                                    : calculateExpectedPnL.rateReturn > 0
                                      ? '+' + calculateExpectedPnL.rateReturn + '%'
                                      : '0%'}
                            </AppText>
                        </View>
                        <View className="flex-row items-center justify-between">
                            <View className="flex-col w-[65%]" style={proportStyles.gap8}>
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text-subtle] font-[500]"
                                    style={proportStyles.fs14}
                                >
                                    {t('investment_price')}(USDT)
                                </AppText>

                                <View
                                    className="bg-[--color-background-primary50] justify-center"
                                    style={[
                                        proportStyles.p12,
                                        proportStyles.h48,
                                        proportStyles.br5,
                                    ]}
                                >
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
                                                placeholder={
                                                    t('commonall_enterfield_text_please_enter') +
                                                    t('commonall_enterfield_text_amount_ccy')
                                                }
                                                keyboardType="numeric"
                                                maxLength={15}
                                                placeholderTextColor="#afafaf"
                                                className="text-[--color-text]"
                                                value={closePositionData.price}
                                                style={[inputFontStyle]}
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
                                        <AppText
                                            fontFamily="medium"
                                            className="text-[--color-text-subtle] font-[400] text-center"
                                            style={proportStyles.fs14}
                                        >
                                            {t('swaptrade_modal_dialog_option_market')}
                                        </AppText>
                                    )}
                                </View>
                            </View>
                            <View className="flex-col w-[30%]" style={proportStyles.gap8}>
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text-subtle] font-[500]"
                                    style={proportStyles.fs14}
                                >
                                    {t('stonks_order_type')}
                                </AppText>
                                <DropdownSelector
                                    renderTrigger={() => (
                                        <View
                                            className="flex-row items-center justify-between bg-[--color-background-primary50]"
                                            style={[
                                                proportStyles.p12,
                                                proportStyles.br5,
                                                proportStyles.h48,
                                            ]}
                                        >
                                            <AppText
                                                fontFamily="medium"
                                                className="text-[--color-text] font-[500]"
                                                style={[proportStyles.fs14, proportStyles.lh16]}
                                            >
                                                {entrustType.label}
                                            </AppText>
                                            <Icon size={16} color="--color-text" icon="&#xe638;" />
                                        </View>
                                    )}
                                    renderItem={(item) => (
                                        <View
                                            className="w-[100%] flex-row justify-center items-center"
                                            style={[proportStyles.ph8, proportStyles.pv8]}
                                        >
                                            <AppText
                                                fontFamily="medium"
                                                className="text-[--color-text] font-[400]"
                                                style={proportStyles.fs14}
                                            >
                                                {item.label}
                                            </AppText>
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
                                        setEntrustTypeKey(opction.key)
                                        // console.log('选中:', key, opction)
                                    }}
                                />
                            </View>
                        </View>

                        {/* <AppText fontFamily="medium" className="text-[--color-text-subtle] text-[14px] font-[500]">
                        数量(USD)
                    </AppText> */}
                        <HStack className="justify-between">
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text-subtle]"
                                style={proportStyles.fs14}
                            >
                                {t('swaptrade_input_placeholder_label_amount')} (USDT)
                            </AppText>
                            <VStack className="flex-row items-center">
                                <Icon size={14} color="--color-text" icon="&#xe653;" />
                                <AppText
                                    fontFamily="medium"
                                    useFontForAllLanguages
                                    className="text-[--color-text] font-[500]"
                                    style={[
                                        proportStyles.ml4,
                                        proportStyles.fs12,
                                        proportStyles.lh14,
                                    ]}
                                >
                                    {truncateDecimals(currentPosition.nowAmtTotal, 4)}{' '}
                                    {t('commonall_enterfield_btn_max')}
                                </AppText>
                            </VStack>
                        </HStack>
                        <View
                            className="bg-[--color-background-primary50] flex-row items-center justify-between"
                            style={[proportStyles.p12, proportStyles.br5]}
                        >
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
                                        t('commonall_enterfield_text_quantity')
                                    }
                                    keyboardType="numeric"
                                    // maxLength={11}
                                    style={[inputFontStyle]}
                                    value={getDisplayText()}
                                    placeholderTextColor="#afafaf"
                                    onFocus={handleQuantityFocus}
                                    onKeyPress={handleQuantityKeyPress}
                                    onChangeText={handleQuantityChange}
                                    className="text-[--color-text]"
                                />
                            </Input>
                            <Pressable onPress={handleMaxAmount}>
                                <AppText
                                    fontFamily="medium"
                                    className="text-[#4A99E9] font-[400]"
                                    style={proportStyles.fs14}
                                >
                                    {' '}
                                    {t('commonall_column_tab_all')}
                                </AppText>
                            </Pressable>
                        </View>
                    </View>
                    <View style={[proportStyles.mb30, proportStyles.mt10]}>
                        <StepSelector
                            steps={numbersteps}
                            value={positionNumber}
                            onValueChange={setPositionNumber}
                            customSymbol="%"
                        />
                        {/* ✅ 显示预期盈亏 */}

                        <View
                            className="flex-row items-center justify-between"
                            style={proportStyles.pt12}
                        >
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text-subtle] font-[400]"
                                style={proportStyles.fs14}
                            >
                                {t('stonks_pnL_estimated')}
                            </AppText>
                            <AppText
                                fontFamily="medium"
                                useFontForAllLanguages
                                className={`text-[${calculateExpectedPnL.pnl > 0 ? '--color-text-up' : calculateExpectedPnL.pnl === 0 ? '--color-text-subtle' : '--color-text-down'}] font-[600]`}
                                style={proportStyles.fs14}
                            >
                                {calculateExpectedPnL.pnl > 0 ? '+' : ''}
                                {calculateExpectedPnL.pnl} USDT
                            </AppText>
                        </View>
                    </View>
                    <View
                        className="border-b border-[--color-background-primary100]"
                        style={[proportStyles.mt20, proportStyles.mb20]}
                    ></View>
                    <View style={proportStyles.mb20}>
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
            </TouchableWithoutFeedback>
        </BottomCard>
    )
})

export default ContractPositionDialog
