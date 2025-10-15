import React, {
    forwardRef,
    useEffect,
    useMemo,
    useRef,
    useState,
    useCallback,
    useImperativeHandle,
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
const ContractPositionDialog = forwardRef((props, ref) => {
    const { t } = useTranslation()
    const allPositions =
        useSelector((state) => state.contract.contractPublicInfo?.myPositions) || []
    const [positionId, setPositionId] = useState(null)
    const options = [
        { key: 'limitPrice', label: t('ok_component_okline_onchart_limit') },
        { key: 'marketPrice', label: t('swaptrade_modal_dialog_option_market') },
    ]
    // 委托类型
    const [entrustType, setEntrustType] = useState(options[0])
    const [limitClosePosition, setlimitClosePosition] = useState({
        closePrice: '',
        closeQuantity: '',
    })
    const [marketClosePosition, setmarketClosePosition] = useState('')
    const [currentPosition, setCurrentPosition] = useState({})
    const bottomSheetRef = useRef(null)

    const toast = useToast()

    // useEffect(() => {
    //     pubSub.subscribe('updatePosition', (data) => {
    //         setCurrentPosition(data)
    //     })
    // }, [])

    useEffect(() => {
        if (positionId) {
            // 实时获取最新数据 rateReturn
            const positionData = allPositions.find((pos) => pos.id === positionId)
            setCurrentPosition((prevPosition) => ({
                ...prevPosition,
                rateReturn: positionData?.rateReturn,
            }))
        }
    }, [positionId, allPositions])

    const calculateExpectedPnl = useMemo(() => {
        // 1. 检查必填字段
        if (
            !currentPosition ||
            isNaN(currentPosition.avgPrice) ||
            (entrustType.key === 'limitPrice' &&
                (isNaN(limitClosePosition.closePrice) ||
                    isNaN(limitClosePosition.closeQuantity) ||
                    limitClosePosition.closeQuantity <= 0)) ||
            (entrustType.key === 'marketPrice' &&
                (isNaN(marketClosePosition) || marketClosePosition <= 0))
        ) {
            return '--'
        }

        // 2. 获取平仓价格和数量
        const closePrice =
            entrustType.key === 'limitPrice'
                ? currentPosition.markPrice || limitClosePosition.closePrice
                : currentPosition.markPrice // 市价用
        const amount =
            entrustType.key === 'limitPrice'
                ? limitClosePosition.closeQuantity
                : marketClosePosition

        // 3. 计算盈亏（longFlag === 1 是多仓，2 是空仓）
        let pnl
        if (currentPosition.longFlag === 1) {
            pnl = amount * (closePrice - currentPosition.avgPrice) // 多仓
        } else if (currentPosition.longFlag === 2) {
            pnl = amount * (currentPosition.avgPrice - closePrice) // 空仓
        } else {
            return '--' // 未知方向
        }

        // 4. 返回格式化结果
        return isNaN(pnl) ? '--' : truncateDecimals(pnl, 2)
    }, [
        currentPosition,
        limitClosePosition.closePrice,
        limitClosePosition.closeQuantity,
        marketClosePosition,
        entrustType,
    ])

    const handleBottomChanges = useCallback(
        (visible) => {
            if (visible) {
                // 更新价格，保留已有数量
                setlimitClosePosition((prev) => ({
                    closePrice: currentPosition.markPrice || '',
                    closeQuantity: prev.closeQuantity || '',
                }))
            } else {
                // 重置所有状态
                setlimitClosePosition({
                    closePrice: '',
                    closeQuantity: '',
                })
                setmarketClosePosition('')
            }
        },
        [entrustType.key, currentPosition.markPrice],
    )

    const clickPositionButton = () => {
        let params = {
            symbol: currentPosition?.symbol,
            posId: currentPosition?.id,
            orderType: entrustType.key === 'limitPrice' ? 1 : 2, // 1 限价 2 市价
            openType: 2, // 1 开仓 2 平仓
            side: currentPosition.longFlag,
            vol:
                entrustType.key === 'limitPrice'
                    ? limitClosePosition.closeQuantity
                    : marketClosePosition,
            coType: 1,
        }
        if (entrustType.key === 'limitPrice') params.price = limitClosePosition.closePrice
        createStockContractOrder(params)
            .then((res) => {
                toast.show({
                    message: '平仓成功',
                    type: 'success',
                    duration: 2000,
                    position: 'top',
                    offset: -80,
                })
            })
            .catch(() => {
                toast.show({
                    message: '平仓失败',
                    type: 'error',
                    duration: 2000,
                    position: 'top',
                    offset: -80,
                })
            })
            .finally(() => {
                setlimitClosePosition(() => {
                    return {
                        ...limitClosePosition,
                        closeQuantity: '',
                    }
                })
                setmarketClosePosition('')
                bottomSheetRef.current?.close()
            })
    }

    // useEffect(() => {
    //     setlimitClosePosition(limitClosePosition)
    //     setmarketClosePosition(marketClosePosition)
    // }, [limitClosePosition, marketClosePosition])

    useImperativeHandle(ref, () => ({
        open: (data) => {
            setPositionId(data.id)
            setCurrentPosition(data)
            // console.log('aaaaaaaaaaa', id)
            bottomSheetRef.current?.open()
        },
    }))
    return (
        <BottomCard ref={bottomSheetRef} snapPoints={['55%']} handleChanges={handleBottomChanges}>
            <View>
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
                                    <Icon size={22} color="--color-text" icon="&#xe63e;" />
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
                                {currentPosition.symbol + '.M-USD'}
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
                        <Text
                            className={`text-[${currentPosition.rateReturn > 0 ? '--color-text-up' : '--color-text-down'}] text-[16px] font-[500] leading-[20px] `}
                        >
                            {currentPosition.rateReturn < 0
                                ? '-' + Math.abs(currentPosition.rateReturn) + '%'
                                : currentPosition.rateReturn > 0
                                  ? '+' + currentPosition.rateReturn + '%'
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
                                            maxLength={11}
                                            placeholderTextColor="#afafaf"
                                            className="text-[--color-text]"
                                            value={limitClosePosition.closePrice}
                                            onChangeText={(text) => {
                                                setlimitClosePosition({
                                                    ...limitClosePosition,
                                                    closePrice: formatDecimalInput(text, 3),
                                                })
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
                            <Icon size={14} color="--color-text" icon="&#xe653;" />
                            <Text className="text-[--color-text] ml-1 font-[500] text-[12px] leading-[14px]">
                                {currentPosition.nowAmtTotal} {t('commonall_enterfield_btn_max')}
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
                                maxLength={11}
                                value={
                                    entrustType.key === 'limitPrice'
                                        ? limitClosePosition.closeQuantity
                                        : marketClosePosition
                                }
                                placeholderTextColor="#afafaf"
                                onChangeText={(text) => {
                                    if (entrustType.key === 'limitPrice') {
                                        setlimitClosePosition((prev) => {
                                            return {
                                                ...limitClosePosition,
                                                closeQuantity: formatDecimalInput(text, 3),
                                            }
                                        })
                                        return
                                    }
                                    if (entrustType.key === 'marketPrice') {
                                        setmarketClosePosition(formatDecimalInput(text, 3))
                                    }
                                }}
                                className="text-[--color-text]"
                            />
                        </Input>
                        <TouchableOpacity
                            onPress={() => {
                                setlimitClosePosition({
                                    ...limitClosePosition,
                                    closeQuantity: currentPosition.nowAmtTotal,
                                })
                                setmarketClosePosition(currentPosition.nowAmtTotal)
                            }}
                        >
                            <Text className="text-[#4A99E9] text-[14px] font-[400]">
                                {' '}
                                {t('commonall_column_tab_all')}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
                <View
                    className={`border-b border-[--color-background-primary100] mt-[20px] mb-[20px]`}
                ></View>
                <View className="px-3 mb-[20px] ">
                    {/* <Text className="text-[--color-text-subtle] text-[14px] font-[500]">
                        {calculateExpectedPnl > 0
                            ? '+' + Math.abs(calculateExpectedPnl) + 'USD'
                            : calculateExpectedPnl < 0
                              ? '-' + Math.abs(calculateExpectedPnl) + 'USD'
                              : '0 USD'}
                    </Text> */}
                    <Button
                        title={t('commonall_filter_btn_apply')}
                        type={
                            (
                                entrustType.key === 'limitPrice'
                                    ? limitClosePosition.closePrice &&
                                      limitClosePosition.closeQuantity
                                    : marketClosePosition
                            )
                                ? 'black'
                                : 'disable'
                        }
                        // {closeThePositionNumber ? 'black' : 'disable'}
                        isRounded
                        isDisabled={
                            entrustType.key === 'limitPrice'
                                ? !(
                                      limitClosePosition.closePrice &&
                                      limitClosePosition.closeQuantity
                                  )
                                : !marketClosePosition
                        }
                        fontColor={
                            (
                                entrustType.key === 'limitPrice'
                                    ? limitClosePosition.closePrice &&
                                      limitClosePosition.closeQuantity
                                    : marketClosePosition
                            )
                                ? '--bg-color'
                                : '--color-text'
                        }
                        onPress={clickPositionButton}
                    ></Button>
                </View>
            </View>
        </BottomCard>
    )
})

export default ContractPositionDialog
