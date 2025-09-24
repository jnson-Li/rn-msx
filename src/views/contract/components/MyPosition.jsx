import React, { useEffect, useState, useCallback, useMemo } from 'react'
import { View, Text, Pressable, TouchableOpacity, FlatList } from 'react-native'
import SettingRow from '@/components/SettingRow'
import { HStack } from '@/components/ui'
import { pubSub } from '@/views/contract/utils/pubsub'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { truncateDecimals } from '@/utils/utils.js'
import Icon from '../../../components/Icon'
import { createStockContractOrder } from '@/api/contract.js'
import { useToast } from '@/hooks/useToast.jsx'
import { setComputedPositions } from '@/store/slices/contractslices.js'
import { useTradingData } from '@/hooks/useTradingData'
import EmptyDataComponent from '@/components/EmptyDataComponent'
export default function MyPosition({
    stopProfitRef,
    closeThePositionRef,
    adjustMarginRef,
    handleDataEmpty,
    shareDialogRef,
    marklist,
}) {
    const currentContract = useSelector((state) => state.contract.currentContract)
    const resolution = useSelector((state) => state.contract.resolution || '15m')
    const contractPublicInfo = useSelector((state) => state.contract.contractPublicInfo)
    const { t } = useTranslation()
    const toast = useToast()
    const dispath = useDispatch()

    const positions = useMemo(
        () => contractPublicInfo?.myPositions || [],
        [contractPublicInfo?.myPositions],
    )

    const { data: realTimeData } = useTradingData()

    const [positionList, setPositionList] = useState(positions)

    useEffect(() => {
        if (!realTimeData?.mark_prices || !positions.length) {
            setPositionList(positions)
            return
        }

        const updatedPositions = positions?.map((item) => {
            // 如果没有对应的标记价格，直接返回原item
            if (!realTimeData.mark_prices || !realTimeData.mark_prices[item.symbol]) {
                return item
            }

            const newMarkPrice = parseFloat(realTimeData.mark_prices[item.symbol])
            const avgPrice = parseFloat(item.avgPrice)
            const quantity = parseFloat(item.nowVolTotal)
            const usedMargin = parseFloat(item.useMargin)
            const isLong = item.longFlag === 1

            // 计算价格差
            const priceDiff = isLong ? newMarkPrice - avgPrice : avgPrice - newMarkPrice

            // 计算未实现盈亏
            const unrealizedPnL = priceDiff * quantity

            // 计算回报率
            const returnRate = usedMargin > 0 ? (unrealizedPnL / usedMargin) * 100 : 0

            return {
                ...item,
                markPrice: newMarkPrice.toString(),
                pnl: unrealizedPnL.toFixed(2),
                rateReturn: returnRate.toFixed(2),
            }
        })
        dispath(setComputedPositions(updatedPositions))
        setPositionList(updatedPositions)
    }, [positions, realTimeData])

    // 通知父组件数据是否为空
    // useEffect(() => {
    //     handleDataEmpty(isEmpty(positionList))
    // }, [positionList, handleDataEmpty])

    const handleClose = useCallback(
        (currentPosition, modelType) => {
            pubSub.publish('updatePosition', currentPosition)

            switch (modelType) {
                case 'adjustMargin':
                    adjustMarginRef.current?.open(currentPosition)
                    break
                case 'setStopProfit':
                    stopProfitRef.current?.open(currentPosition)
                    break
                case 'stopLoss':
                    closeThePositionRef.current?.open(currentPosition)
                    break
            }
        },
        [adjustMarginRef, stopProfitRef, closeThePositionRef],
    )

    const handleClosePosition = useCallback(
        async (currentPosition) => {
            const params = {
                symbol: currentPosition?.symbol,
                posId: currentPosition?.id,
                orderType: 2, // 2 市价
                openType: 2, // 1 开仓 2 平仓
                side: currentPosition.longFlag,
                vol: currentPosition.nowVolTotal,
                coType: currentPosition.coType,
            }

            try {
                await createStockContractOrder(params)
                toast.show({
                    message: '平仓成功',
                    type: 'success',
                    duration: 2000,
                    position: 'top',
                    offset: -80,
                })
            } catch (err) {
                console.error('平仓失败:', err)
                toast.show({
                    message: '平仓失败',
                    type: 'error',
                    duration: 2000,
                    position: 'top',
                    offset: -80,
                })
            }
        },
        [toast],
    )

    const handleShare = useCallback(
        (item) => {
            shareDialogRef.current?.open({
                ...item,
                entrance: 'myPosition',
            })
        },
        [shareDialogRef],
    )

    // 格式化价格显示
    const formatPrice = useCallback((price, isPositive) => {
        const absValue = Math.abs(price)
        if (price === 0) return '$0'
        return isPositive ? `$${absValue}` : `-$${absValue}`
    }, [])

    // 格式化百分比显示
    const formatPercentage = useCallback((rate) => {
        const absValue = Math.abs(rate)
        if (rate === 0) return '0%'
        return rate > 0 ? `+${absValue}%` : `-${absValue}%`
    }, [])

    // 获取颜色样式
    const getColorStyle = useCallback((value) => {
        if (value > 0) return 'green'
        if (value < 0) return 'red'
        return 'grey'
    }, [])

    // 渲染每个持仓项
    const renderItem = useCallback(
        ({ item }) => (
            <View className="bg-[--color-background-primary50] p-[12px] rounded-[16px] mt-[12px]">
                <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center gap-[8px] mb-[10px]">
                        <View
                            className={`pb-[2px] pt-[1px] px-[4px] bg-[${item.longFlag === 1 ? '--color-text-up' : '--color-text-down'}] rounded-[4px]`}
                        >
                            <Text className="text-[#fff] text-center text-[12px] font-[600]">
                                {item.longFlag == 1
                                    ? t('stonks_open_long')
                                    : t('stonks_open_short')}
                            </Text>
                        </View>
                        <Text className="text-[--color-text] text-[14px] font-[500]">
                            {item.type === 1 ? item.symbol + '.M-USD' : item.symbol}
                        </Text>
                        <Text className="text-[--color-text] text-[12px] font-[400]">
                            {t('commonall_filter_dropdown_perpetual')}
                        </Text>
                        <Text
                            className={`text-[${item.longFlag === 1 ? '--color-text-up' : '--color-text-down'}] text-[14px] font-[500]`}
                        >
                            {item.marginMode === 1
                                ? t('trade_charts_subtitle_riskreward_crossposition')
                                : t('trade_charts_subtitle_riskreward_isoposition')}
                            {item.leverage + 'X'}
                        </Text>
                    </View>
                    <TouchableOpacity hitSlop={50} onPress={() => handleShare(item)}>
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
                        value: formatPrice(item.pnl, item.pnl > 0),
                        color: getColorStyle(item.pnl),
                        fontSize: 'lg',
                        weight: 'bold',
                    }}
                    rightContent={{
                        value: formatPercentage(item.rateReturn),
                        color: getColorStyle(item.rateReturn),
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
                            <Pressable onPress={() => handleClose(item, 'adjustMargin')}>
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
                            {t('stonks_oneClick_close')}
                        </Text>
                    </Pressable>
                    <Pressable
                        onPress={() => handleClose(item, 'stopLoss')}
                        className="w-[48%] bg-[--color-background-primary100] rounded-[8px] p-3"
                    >
                        <Text className="text-[--color-text] text-center text-[14px]">
                            {t('trade_stop_order_chart_tp_sl_hover_close')}
                        </Text>
                    </Pressable>
                </HStack>
            </View>
        ),
        [
            t,
            handleShare,
            formatPrice,
            getColorStyle,
            formatPercentage,
            truncateDecimals,
            handleClose,
            handleClosePosition,
        ],
    )

    // 空状态渲染
    const renderEmptyComponent = useCallback(() => <EmptyDataComponent showEmpty={true} />, [t])

    return (
        <FlatList
            style={{ flex: 1 }}
            data={positionList || []}
            renderItem={renderItem}
            keyExtractor={(item) => item.id.toString()}
            ListEmptyComponent={renderEmptyComponent}
            contentContainerStyle={
                positionList.length === 0 ? { flex: 1, justifyContent: 'center' } : {}
            }
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled={true} // 开启内部滚动
        />
    )
}
