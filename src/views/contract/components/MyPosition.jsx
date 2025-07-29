import React, { use, useEffect, useState, useCallback } from 'react'
import { View, Text, Pressable } from 'react-native'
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
export default function MyPosition({ stopProfitRef, closeThePositionRef, adjustMarginRef }) {
    const contract = useSelector((state) => state.contract)
    const [positions, setPositions] = useState(contract.contractPublicInfo?.myPositions || [])
    const { t } = useTranslation()
    const toast = useToast()
    useEffect(() => {
        setPositions(contract.contractPublicInfo?.myPositions)
    }, [contract.contractPublicInfo?.myPositions])

    const handleClose = (currentPosition, modelType) => {
        pubSub.publish('updatePosition', currentPosition)
        if (modelType === 'adjustMargin') {
            adjustMarginRef.current?.open()
        }
        if (modelType === 'setStopProfit') {
            stopProfitRef.current?.open()
        }
        if (modelType === 'stopLoss') {
            closeThePositionRef.current?.open()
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
            coType: 1,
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
            .catch(() => {
                toast.show({
                    message: '平仓失败',
                    type: 'error',
                    duration: 2000,
                    position: 'top',
                    offset: -80,
                })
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
                                {item.symbol + '.M-USD'}
                            </Text>
                            <Text className="text-[--color-text] text-[12px] font-[400] ">
                                {t('commonall_filter_dropdown_perpetual')}
                            </Text>
                            <Text
                                className={`text-[${item.longFlag === 1 ? '--color-text-up' : '--color-text-down'}] text-[14px] font-[500]`}
                            >
                                全仓3x
                            </Text>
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
                                        <Svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            width="24"
                                            height="24"
                                            viewBox="0 0 20 20"
                                            fill="none"
                                        >
                                            <Path
                                                d="M10 5.00008C10.8958 4.97914 11.7447 5.18742 12.5467 5.62492C13.3489 6.06242 13.9791 6.6718 14.4374 7.45305C14.8957 8.2343 15.1248 9.07805 15.1248 9.9843C15.1248 10.8905 14.8957 11.7343 14.4374 12.5155C13.979 13.2968 13.3488 13.9114 12.5467 14.3594C11.7447 14.8073 10.8958 15.0313 10 15.0313C9.10422 15.0313 8.25523 14.8073 7.45305 14.3594C6.65102 13.9114 6.02078 13.2968 5.56234 12.5155C5.10406 11.7343 4.87492 10.8905 4.87492 9.9843C4.87492 9.07805 5.10406 8.2343 5.56234 7.45305C6.02078 6.6718 6.65102 6.06242 7.45305 5.62492C8.25523 5.18742 9.10422 4.97914 10 5.00008ZM10 16C11.0833 16 12.0833 15.7292 13 15.1877C13.9167 14.6459 14.6459 13.9167 15.1877 13C15.7292 12.0833 16 11.0833 16 10C16 8.91672 15.7292 7.91672 15.1877 7C14.6459 6.08328 13.9167 5.35406 13 4.81234C12.0833 4.27078 11.0833 4 10 4C8.91672 4 7.91672 4.27078 7 4.81234C6.08328 5.35391 5.35406 6.08313 4.81234 7C4.27078 7.91672 4 8.91672 4 10C4 11.0833 4.27078 12.0833 4.81234 13C5.35391 13.9167 6.08313 14.6459 7 15.1877C7.91672 15.7292 8.91672 16 10 16ZM9.50008 12.2812C9.50008 12.3437 9.52609 12.4009 9.57812 12.453C9.63016 12.5052 9.68742 12.5312 9.74992 12.5312H10.2501C10.3126 12.5312 10.3698 12.5052 10.4219 12.453C10.4739 12.4009 10.4999 12.3437 10.4999 12.2812V10.4999H12.2812C12.3437 10.4999 12.4009 10.4739 12.453 10.4219C12.5052 10.3698 12.5312 10.3126 12.5312 10.2501V9.74992C12.5312 9.68742 12.5052 9.63016 12.453 9.57812C12.4009 9.52609 12.3437 9.50008 12.2812 9.50008H10.4999V7.71883C10.4999 7.65633 10.4739 7.59898 10.4219 7.5468C10.3698 7.49477 10.3126 7.46875 10.2501 7.46875H9.74992C9.68742 7.46875 9.63016 7.49477 9.57812 7.5468C9.52609 7.59898 9.50008 7.65633 9.50008 7.71883V9.50008H7.71883C7.65633 9.50008 7.59898 9.52609 7.5468 9.57812C7.49477 9.63016 7.46875 9.68742 7.46875 9.74992V10.2501C7.46875 10.3126 7.49477 10.3698 7.5468 10.4219C7.59898 10.4739 7.65633 10.4999 7.71883 10.4999H9.50008V12.2812Z"
                                                fill="black"
                                            />
                                        </Svg>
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
                                onPress={() => handleClose(item, 'stopLoss')}
                                className="w-[48%] bg-[--color-background-primary100] rounded-[8px] p-3"
                            >
                                <Text className="text-[--color-text] text-center text-[14px]">
                                    平仓
                                </Text>
                            </Pressable>
                            <Pressable
                                onPress={() => handleClosePosition(item)}
                                className="w-[48%] bg-[--color-background-primary100] rounded-[8px] p-3"
                            >
                                <Text className="text-[--color-text] text-center text-[14px]">
                                    一键平仓
                                </Text>
                            </Pressable>
                        </HStack>
                    </View>
                ))}
        </>
    )
}
