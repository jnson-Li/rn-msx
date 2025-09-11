import React, { use, useEffect, useState, useCallback } from 'react'
import { View, Text, Pressable, TouchableOpacity } from 'react-native'
import SettingRow from '@/components/SettingRow'
import { HStack } from '@/components/ui'
import { pubSub } from '@/views/contract/utils/pubsub'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { truncateDecimals } from '@/utils/utils.js'
import Icon from '../../../components/Icon'
import { createStockContractOrder } from '@/api/contract.js'
import { useToast } from '@/hooks/useToast.jsx'
import { Path, Svg, Rect, Circle, G, Defs, ClipPath } from 'react-native-svg'
import { isEmpty } from '@/views/contract/utils/index.js'
export default function MyPosition({
    stopProfitRef,
    closeThePositionRef,
    adjustMarginRef,
    handleDataEmpty,
    shareDialogRef,
}) {
    const contract = useSelector((state) => state.contract)
    const [positions, setPositions] = useState(contract.contractPublicInfo?.myPositions || [])
    const { t } = useTranslation()
    const toast = useToast()
    useEffect(() => {
        setPositions(contract.contractPublicInfo?.myPositions)
        handleDataEmpty(isEmpty(contract.contractPublicInfo?.myPositions))
    }, [contract.contractPublicInfo?.myPositions])

    const handleClose = (currentPosition, modelType) => {
        pubSub.publish('updatePosition', currentPosition)
        if (modelType === 'adjustMargin') {
            adjustMarginRef.current?.open(currentPosition)
        }
        if (modelType === 'setStopProfit') {
            stopProfitRef.current?.open(currentPosition)
        }
        if (modelType === 'stopLoss') {
            closeThePositionRef.current?.open(currentPosition)
        }
    }

    const handleClosePosition = (currentPosition) => {
        let params = {
            symbol: currentPosition?.symbol,
            posId: currentPosition?.id,
            orderType: 2, // 2 市价
            openType: 2, // 1 开仓 2 平仓
            side: currentPosition.longFlag,
            vol: currentPosition.nowVolTotal,
            coType: currentPosition.coType,
        }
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
            .catch((err) => {
                toast.show({
                    message: '平仓失败',
                    type: 'error',
                    duration: 2000,
                    position: 'top',
                    offset: -80,
                })
                console.log("err",err);
                
            })
            .finally(() => {})
        
    }

    return (
        <>
            {positions?.length > 0 &&
                positions.map((item, index) => (
                    <View
                        key={item.id}
                        className="bg-[--color-background-primary50] p-[12px] rounded-[16px] mt-[12px]"
                    >
                        <View className="flex-row items-center justify-between">
                            <View className="flex-row items-center gap-[8px] mb-[10px]">
                                <View
                                    className={`pb-[2px] pt-[1px] px-[4px] bg-[${item.longFlag === 1 ? '--color-text-up' : '--color-text-down'}] rounded-[4px]`}
                                >
                                    <Text className="text-[#fff] text-center text-[12px] font-[600]">
                                        {item.longFlag == 1
                                            ? `${t('stonks_open_long')}`
                                            : `${t('stonks_open_short')}`}
                                    </Text>
                                </View>
                                <Text className="text-[--color-text] text-[14px] font-[500] ">
                                    {item.type === 1 ? (item.symbol + '.M-USD') : item.symbol}
                                </Text>
                                <Text className="text-[--color-text] text-[12px] font-[400] ">
                                    {t('commonall_filter_dropdown_perpetual')}
                                </Text>
                                <Text
                                    className={`text-[${item.longFlag === 1 ? '--color-text-up' : '--color-text-down'}] text-[14px] font-[500]`}
                                >
                                    {item.marginMode === 1 ? '全仓' : '逐仓'}
                                    {item.leverage + 'X'}
                                </Text>
                            </View>
                            <TouchableOpacity
                                hitSlop={50}
                                onPress={() => {
                                    // console.log('item', item)

                                    shareDialogRef.current?.open({
                                        ...item,
                                        entrance: 'myPosition',
                                    })
                                }}
                            >
                                <Icon size={18} color="--color-text" icon="&#xe606;" />
                            </TouchableOpacity>
                        </View>

                        <SettingRow
                            leftContent={{
                                value: t('stonks_unrealized_pnl'),
                                color: 'grey',
                                size: 'sm',
                            }}
                            rightContent={{
                                value: t('stonks_return_rate'),
                                color: 'grey',
                                size: 'sm',
                            }}
                            className="py-1"
                        />
                        <SettingRow
                            leftContent={{
                                value:
                                    item.pnl < 0
                                        ? '-$' + Math.abs(item.pnl)
                                        : item.pnl > 0
                                          ? '$' + item.pnl
                                          : '$0',
                                color: item.pnl > 0 ? 'green' : item.pnl < 0 ? 'red' : 'grey',
                                fontSize: 'lg',
                                weight: 'bold',
                            }}
                            rightContent={{
                                value:
                                    item.rateReturn < 0
                                        ? '-' + Math.abs(item.rateReturn) + '%'
                                        : item.rateReturn > 0
                                          ? '+' + item.rateReturn + '%'
                                          : '0%',
                                color:
                                    item.rateReturn > 0
                                        ? 'green'
                                        : item.rateReturn < 0
                                          ? 'red'
                                          : 'grey',
                                fontSize: 'lg',
                                weight: 'bold',
                            }}
                            className="py-1"
                        />
                        <SettingRow
                            leftContent={{
                                value: t('commonall_enterfield_text_amount_ccy'),
                                color: 'grey',
                                size: 'sm',
                            }}
                            rightContent={{
                                value: t('stonks_margin'),
                                color: 'grey',
                                size: 'sm',
                            }}
                            className="py-1"
                        />
                        <SettingRow
                            leftContent={{
                                value: truncateDecimals(item.nowAmtTotal, 2) + ' USD',
                                weight: 'bold',
                            }}
                            rightContent={{
                                value: item.posMargin,
                                weight: 'bold',
                                icon: item.marginMode === 2 && (
                                    <Pressable
                                        onPress={() => {
                                            handleClose(item, 'adjustMargin')
                                        }}
                                    >
                                        <Icon size={24} color="--color-text" icon="&#xe602;" />
                                    </Pressable>
                                ),
                            }}
                            className="py-1"
                        />
                        <SettingRow
                            leftContent={{
                                value: t('stonks_opening_prices'),
                                color: 'grey',
                                size: 'sm',
                            }}
                            rightContent={{
                                value: t('stonks_mark_price'),
                                color: 'grey',
                                size: 'sm',
                            }}
                            className="py-1"
                        />
                        <SettingRow
                            leftContent={{
                                value: item.avgPrice,
                                weight: 'bold',
                            }}
                            rightContent={{
                                value: item.markPrice,
                                // color: 'green',
                                weight: 'bold',
                            }}
                        />
                        <SettingRow
                            leftContent={{
                                value: t('stonks_liquidation_price'),
                                color: 'grey',
                                size: 'sm',
                            }}
                            rightContent={{
                                value:
                                    t('trade_stop_order_chart_tp_sl_quick_add_tp') +
                                    '/' +
                                    t('trade_stop_order_chart_tp_sl_quick_add_sl'),
                                color: 'grey',
                                size: 'sm',
                            }}
                            className="py-1"
                        />

                        <SettingRow
                            leftContent={{
                                value: item.liqPrice,
                                weight: 'bold',
                            }}
                            rightContent={{
                                value:
                                    (item.profitPrice == 0 ? '--' : item.profitPrice) +
                                    ' / ' +
                                    (item.lossPrice == 0 ? '--' : item.lossPrice),
                                weight: 'bold',
                                color: 'grey',
                                icon: (
                                    <Pressable onPress={() => handleClose(item, 'setStopProfit')}>
                                        <Icon size={24} color="--color-text" icon="&#xe630;" />
                                    </Pressable>
                                ),
                            }}
                            className="py-1"
                        />
                        <HStack className="items-center justify-between pt-2">
                            <Pressable
                                onPress={() => handleClosePosition(item)}
                                className="w-[48%] bg-[--color-background-primary100] rounded-[8px] p-3"
                            >
                                <Text className="text-[--color-text] text-center text-[14px]">
                                    一键平仓
                                </Text>
                            </Pressable>
                            <Pressable
                                onPress={() => handleClose(item, 'stopLoss')}
                                className="w-[48%] bg-[--color-background-primary100] rounded-[8px] p-3"
                            >
                                <Text className="text-[--color-text] text-center text-[14px]">
                                    平仓
                                </Text>
                            </Pressable>
                        </HStack>
                    </View>
                ))}
        </>
    )
}
