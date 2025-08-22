import React, {
    forwardRef,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    useImperativeHandle,
} from 'react'
import Icon from '@/components/Icon'
import SettingRow from '@/components/SettingRow'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import { Pressable, Text, View } from 'react-native'
import { Input, InputField } from '@/components/ui'
import { pubSub } from '@/views/contract/utils/pubsub'
import { useTranslation } from 'react-i18next'
import { truncateDecimals } from '@/utils/utils.js'
import { useToast } from '@/hooks/useToast.jsx'
import { stockContractPositionProfitLoss } from '@/api/contract.js'
import { useSelector } from 'react-redux'
const ContractStopProfitDialog = forwardRef((props, ref) => {
    const allPositions = useSelector(
        (state) => state.contract.contractPublicInfo?.myPositions || [],
    )
    const [positionId, setPositionId] = useState(null)
    const [currentPosition, setCurrentPosition] = useState({})
    const [stopProfitNumber, setStopProfitNumber] = useState('') // 止盈价格
    const [stopLossNumber, setStopLossNumber] = useState('') // 止损价格
    const bottomSheetRef = useRef(null)
    const { t } = useTranslation()
    const toast = useToast()
    useEffect(() => {
        if (positionId) {
            // 实时获取最新数据 markPrice
            const positionData = allPositions.find((pos) => pos.id === positionId)
            setCurrentPosition((prevPosition) => ({
                ...prevPosition,
                markPrice: positionData?.markPrice,
            }))
        }
    }, [positionId, allPositions])

    // 止盈价格计算
    const handleStopProfitNumber = useCallback(
        (currentPosition) => {
            const { avgPrice, nowVolTotal, longFlag, pricePrecision } = currentPosition
            if (!stopProfitNumber || !avgPrice || !nowVolTotal) return '--'

            const priceDiff =
                (parseFloat(stopProfitNumber) - parseFloat(avgPrice)) * (longFlag === 1 ? 1 : -1)

            const profit = priceDiff * parseFloat(nowVolTotal)

            return truncateDecimals(profit, pricePrecision || 2)
        },
        [stopProfitNumber],
    )
    // 止损价格计算
    const handleStopLossNumber = useCallback(
        (currentPosition) => {
            const { avgPrice, nowVolTotal, longFlag, pricePrecision } = currentPosition
            if (!stopLossNumber || !avgPrice || !nowVolTotal) return '--'

            const priceDiff =
                (parseFloat(stopLossNumber) - parseFloat(avgPrice)) * (longFlag === 1 ? 1 : -1)

            const loss = priceDiff * parseFloat(nowVolTotal)

            return truncateDecimals(loss, pricePrecision || 2)
        },
        [stopLossNumber],
    )

    const handleConfirm = () => {
        const openPrice = parseFloat(currentPosition.avgPrice)

        if (stopProfitNumber) {
            const tpPrice = parseFloat(stopProfitNumber)
            if (currentPosition.longFlag == 1) {
                // 多头止盈价格必须高于开仓价格
                if (tpPrice <= openPrice) {
                    toast.show({
                        message: '设置做多止盈价格时，止盈价格必须高于开仓价格',
                        type: 'warning',
                        duration: 2000,
                        position: 'top',
                        offset: -80,
                    })
                    return false
                }
            } else if (currentPosition.longFlag == 2) {
                // 空头止盈价格必须低于开仓价格
                if (tpPrice >= openPrice) {
                    toast.show({
                        message: '设置做空止盈价格时，止盈价格必须低于开仓价格',
                        type: 'warning',
                        duration: 2000,
                        position: 'top',
                        offset: -80,
                    })
                    return false
                }
            }
        }

        if (stopLossNumber) {
            const slPrice = parseFloat(stopLossNumber)

            if (currentPosition.longFlag == 1) {
                // 多头止损价格必须低于开仓价格
                if (slPrice >= openPrice) {
                    toast.show({
                        message: '设置做多止损价格时，止损价格必须低于开仓价格',
                        type: 'warning',
                        duration: 2000,
                        position: 'top',
                        offset: -80,
                    })
                    return false
                }
            } else if (currentPosition.longFlag == 2) {
                // 空头止损价格必须高于开仓价格
                if (slPrice <= openPrice) {
                    toast.show({
                        message: '设置做空止损价格时，止损价格必须高于开仓价格',
                        type: 'warning',
                        duration: 2000,
                        position: 'top',
                        offset: -80,
                    })
                    return false
                }
            }
        }

        setStopProfit(stopProfitNumber, stopLossNumber)
    }

    const setStopProfit = (tpPrice, slPrice) => {
        let params = {
            posId: currentPosition.id,
        }
        if (tpPrice) {
            params.stopProfitPrice = tpPrice
        }
        if (slPrice) {
            params.stopLossPrice = slPrice
        }
        console.log('[ params ] >', params)

        stockContractPositionProfitLoss(params).then((res) => {
            toast.show({
                message: '设置止盈止损成功',
                type: 'success',
                duration: 2000,
                position: 'top',
                offset: -80,
            })
            bottomSheetRef.current?.close()
        })
    }

    const handleBottomChanges = (visible) => {
        if (visible) {
            setStopProfitNumber(currentPosition.profitPrice != 0 ? currentPosition.profitPrice : '')
            setStopLossNumber(currentPosition.lossPrice != 0 ? currentPosition.lossPrice : '')
        } else {
            setStopProfitNumber('')
            setStopLossNumber('')
        }
    }

    useImperativeHandle(ref, () => ({
        open: (data) => {
            setPositionId(data.id) //
            setCurrentPosition(data)
            console.log('aaaaaaaaaaa', data)

            bottomSheetRef.current?.open()
        },
    }))

    return (
        <BottomCard ref={bottomSheetRef} snapPoints={['65%']} handleChanges={handleBottomChanges}>
            <View className="px-3 pb-3 ">
                <View className="pb-[20px]">
                    <SettingRow
                        leftContent={{
                            value:
                                t('trade_stop_order_chart_tp_sl_quick_add_tp') +
                                t('trade_stop_order_chart_tp_sl_quick_add_sl'),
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
                <View className="flex-row pb-[20px] items-center gap-[8px]">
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
                <View className="flex-col gap-[8px] border-b border-[--color-background-primary100] pb-[20px]">
                    <SettingRow
                        leftContent={{
                            value: t('stonks_opening_prices') + ' (USD)',
                            color: 'grey',
                        }}
                        rightContent={{
                            value: currentPosition.avgPrice,
                            weight: 'bold',
                        }}
                    />
                    <SettingRow
                        leftContent={{
                            value: t('swaptrade_modal_dialog_option_market') + ' (USD)',
                            color: 'grey',
                        }}
                        rightContent={{
                            value: truncateDecimals(currentPosition.markPrice, 2),

                            weight: 'bold',
                        }}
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
                                placeholder={
                                    t('trade_charts_subtitle_riskreward_crossposition') +
                                    t('ok_component_okline_onchart_tooltip_trigger_price')
                                }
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
                        {t('stonks_price_reaches')}
                        <Text
                            className={`${stopProfitNumber ? 'text-[--color-text] text-[12px] font-[500]' : ''} `}
                        >
                            {' '}
                            {stopProfitNumber ? stopProfitNumber : '--'}
                        </Text>
                        {t('stonks_take_profit_text')}
                        <Text
                            className={`text-[${handleStopProfitNumber(currentPosition) > 0 ? '--color-text-up' : stopProfitNumber == '' ? '--color-text-subtle' : '--color-text-down'}] text-[12px] font-[500]`}
                        >
                            {handleStopProfitNumber(currentPosition)} USD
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
                                placeholder={
                                    t('trade_charts_subtitle_riskreward_isoposition') +
                                    t('ok_component_okline_onchart_tooltip_trigger_price')
                                }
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
                        {t('stonks_price_reaches')}
                        <Text
                            className={`${stopLossNumber ? 'text-[--color-text] text-[12px] font-[500]' : ''} `}
                        >
                            {' '}
                            {stopLossNumber ? stopLossNumber : '--'}
                        </Text>
                        {t('stonks_stop_loss_text')}
                        <Text
                            className={`text-[${handleStopLossNumber(currentPosition) > 0 ? '--color-text-up' : stopLossNumber == '' ? '--color-text-subtle' : '--color-text-down'}] text-[12px] font-[500]`}
                        >
                            {handleStopLossNumber(currentPosition)} USD
                        </Text>
                    </Text>
                </View>
                <View className="px-3 border-t border-[--color-background-primary100] pt-[20px] ">
                    <Button
                        title={t('commonall_filter_btn_apply')}
                        type={stopProfitNumber || stopLossNumber ? 'black' : 'disable'}
                        isDisabled={!stopProfitNumber && !stopLossNumber} // 禁用
                        isRounded
                        fontColor={
                            stopProfitNumber || stopLossNumber ? '--bg-color' : '--color-text'
                        }
                        onPress={() => handleConfirm()}
                    ></Button>
                </View>
            </View>
        </BottomCard>
    )
})

export default ContractStopProfitDialog
