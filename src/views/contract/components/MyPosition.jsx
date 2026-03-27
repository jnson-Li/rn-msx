import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import { View, Text, Pressable, TouchableOpacity, FlatList, TextInput } from 'react-native'
import SettingRow from '@/components/SettingRow'
import { HStack } from '@/components/ui'
import { pubSub } from '@/views/contract/utils/pubsub'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { truncateDecimals } from '@/utils/utils.js'
import Icon from '../../../components/Icon'
import { createStockContractOrder } from '@/api/contract.js'
import { useToast } from '@/hooks/useToast.jsx'
import { updataContractPublicInfo } from '@/store/slices/contractslices.js'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import Animated, {
    useSharedValue,
    useAnimatedReaction,
    useAnimatedProps,
    runOnJS,
} from 'react-native-reanimated'
import { jsTheme } from '@/theme/jstheme'
import { useIsFocused } from '@react-navigation/native'
import { scale } from '@/utils/size-matters'

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput)

const PositionListItem = React.memo(
    ({ item, t, handleClose, handleClosePosition, handleShare, onPnLUpdate }) => {
        const pnlValue = useSharedValue(parseFloat(item.pnl || 0))
        const rateValue = useSharedValue(parseFloat(item.rateReturn || 0))
        const markPriceValue = useSharedValue(parseFloat(item.markPrice || 0))
        const theme = useSelector((state) => state.user.theme)

        const formatPnlJs = (value) => {
            const absValue = Math.abs(value)
            if (value === 0) return '$0'
            return value > 0 ? `$${absValue.toFixed(2)}` : `-$${absValue.toFixed(2)}`
        }

        const formatRateJs = (value) => {
            const absValue = Math.abs(value)
            if (value === 0) return '0%'
            return value > 0 ? `+${absValue.toFixed(2)}%` : `-${absValue.toFixed(2)}%`
        }

        const getColorJs = (value) => {
            if (value > 0) return jsTheme[theme].colorTextUp
            if (value < 0) return jsTheme[theme].colorTextDown
            return jsTheme[theme].colorText
        }

        const initialPnl = parseFloat(item.pnl || 0)
        const initialRate = parseFloat(item.rateReturn || 0)
        const pnlLatestRef = useRef(initialPnl)
        const rateLatestRef = useRef(initialRate)
        const [pnlDisplay, setPnlDisplay] = useState(() => ({
            text: formatPnlJs(initialPnl),
            color: getColorJs(initialPnl),
        }))
        const [rateDisplay, setRateDisplay] = useState(() => ({
            text: formatRateJs(initialRate),
            color: getColorJs(initialRate),
        }))

        const formatPrice = (value) => {
            'worklet'
            const num = Number(value)
            if (!Number.isFinite(num)) return '--'

            const precisionRaw = Number(item?.pricePrecision)
            const precision = Number.isFinite(precisionRaw) ? Math.max(0, precisionRaw) : 2

            let text = num.toFixed(precision)
            if (text.indexOf('.') === -1) return text

            // worklet 内手动去掉小数末尾 0，并移除末尾小数点
            text = text.replace(/\.?0+$/, '')
            return text
        }

        // 监听实时数据更新
        useEffect(() => {
            const unsubscribe = pubSub.subscribe('RealTimeData', (realTimeData) => {
                if (!realTimeData?.mark_prices?.[item.symbol]) return

                const newMarkPrice = parseFloat(realTimeData.mark_prices[item.symbol])

                const avgPrice = parseFloat(item.avgPrice)
                const quantity = parseFloat(item.nowVolTotal)
                const usedMargin = parseFloat(item.posMargin)
                const isLong = item.longFlag === 1

                // console.log("usedMargin>>>>>>>>>>>>>>>>>>",usedMargin);

                // 计算价格差
                const priceDiff = isLong ? newMarkPrice - avgPrice : avgPrice - newMarkPrice
                // 计算未实现盈亏
                const unrealizedPnL = priceDiff * quantity
                // 计算回报率
                const returnRate = usedMargin > 0 ? (unrealizedPnL / usedMargin) * 100 : 0
                // 全仓模式下共享账户可用余额 更新实时数据未实现盈亏
                if (item.marginMode === 1) {
                    onPnLUpdate?.(item.id, unrealizedPnL)
                }
                markPriceValue.value = newMarkPrice
                pnlValue.value = unrealizedPnL
                rateValue.value = returnRate
            })

            return () => unsubscribe()
        }, [item.symbol, item.avgPrice, item.nowVolTotal, item.posMargin])

        const updatePnlDisplay = (v) => {
            pnlLatestRef.current = v
            setPnlDisplay({
                text: formatPnlJs(v),
                color: getColorJs(v),
            })
        }

        const updateRateDisplay = (v) => {
            rateLatestRef.current = v
            setRateDisplay({
                text: formatRateJs(v),
                color: getColorJs(v),
            })
        }

        useAnimatedReaction(
            () => pnlValue.value,
            (value) => {
                runOnJS(updatePnlDisplay)(value)
            },
        )

        useAnimatedReaction(
            () => rateValue.value,
            (value) => {
                runOnJS(updateRateDisplay)(value)
            },
        )

        useEffect(() => {
            setPnlDisplay((d) => ({ ...d, color: getColorJs(pnlLatestRef.current) }))
            setRateDisplay((d) => ({ ...d, color: getColorJs(rateLatestRef.current) }))
        }, [theme])

        const markPriceAnimatedProps = useAnimatedProps(() => ({
            text: formatPrice(markPriceValue.value),
        }))

        const handleSharePress = () => {
            'worklet'
            const shareData = {
                ...item,
                // avgPrice: formatPrice(markPriceValue.value, 2),
                // pnl: formatPrice(pnlValue.value, 2),
                // rateReturn: formatPrice(rateValue.value, 2),
            }
            runOnJS(handleShare)(shareData)
        }
        // console.log('item>>>>>>>>>>>>>>>>', item)
        return (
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
                            {item.coType === 1 ? item.symbol + '-USD' : item.symbol}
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
                    {/* <TouchableOpacity hitSlop={50} onPress={handleSharePress}>
                        <Icon size={18} color="--color-text" icon="&#xe606;" />
                    </TouchableOpacity> */}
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

                <View className="flex-row items-center justify-between py-1">
                    <Text
                        style={{
                            color: pnlDisplay.color,
                            fontSize: 18,
                            fontWeight: 'bold',
                            padding: 0,
                            width: 120,
                        }}
                    >
                        {pnlDisplay.text}
                    </Text>
                    <Text
                        style={{
                            color: rateDisplay.color,
                            fontSize: 18,
                            fontWeight: 'bold',
                            padding: 0,
                            width: 120,
                            textAlign: 'right',
                        }}
                    >
                        {rateDisplay.text}
                    </Text>
                </View>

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
                                <Icon size={scale(24)} color="--color-text" icon="&#xe602;" />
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

                <View className="flex-row items-center justify-between py-1">
                    <Text className="text-[--color-text] text-[14px] font-bold">
                        {item.avgPrice}
                    </Text>
                    <AnimatedTextInput
                        className="text-[--color-text] text-[14px] font-bold"
                        editable={false}
                        style={{ padding: 0, width: 120, textAlign: 'right' }}
                        animatedProps={markPriceAnimatedProps}
                        defaultValue={formatPrice(parseFloat(item.markPrice || 0))}
                    ></AnimatedTextInput>
                </View>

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
                            <Pressable
                                hitSlop={{
                                    top: scale(30),
                                    bottom: scale(30),
                                    left: scale(30),
                                    right: scale(30),
                                }}
                                onPress={() => handleClose(item, 'setStopProfit')}
                            >
                                <Icon size={scale(24)} color="--color-text" icon="&#xe630;" />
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
        )
    },
)

export default function MyPosition({
    stopProfitRef,
    closeThePositionRef,
    adjustMarginRef,
    handleDataEmpty,
    shareDialogRef,
    cacleRealtimePnlAndBalance,
    positions,
    myPositionList,
    stopProfitOnChange,
}) {
    const { t } = useTranslation()
    const toast = useToast()
    const dispath = useDispatch()
    const contractPublicInfo = useSelector((state) => state.contract.contractPublicInfo)
    const isFocused = useIsFocused()
    const pnlMapRef = useRef({})
    const updateTimerRef = useRef(null)
    const pendingUpdateRef = useRef(false)

    // const positions = useMemo(
    //     () => contractPublicInfo?.myPositions || [],
    //     [contractPublicInfo?.myPositions],
    // )

    const handleClose = useCallback(
        (currentPosition, modelType) => {
            pubSub.publish('updatePosition', currentPosition)
            switch (modelType) {
                case 'adjustMargin':
                    adjustMarginRef.current?.open(currentPosition)
                    break
                case 'setStopProfit':
                    stopProfitRef.current?.open(currentPosition, stopProfitOnChange)
                    break
                case 'stopLoss':
                    closeThePositionRef.current?.open(currentPosition, stopProfitOnChange)
                    break
            }
        },
        [adjustMarginRef, stopProfitRef, closeThePositionRef, stopProfitOnChange],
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
                myPositionList() // 更新持仓
                // dispath(updataContractPublicInfo({ PageIndex: 1, PageSize: 10000 }))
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
            console.log('handleShare>>>', item)

            shareDialogRef.current?.open({
                ...item,
                entrance: 'myPosition',
            })
        },
        [shareDialogRef],
    )

    useEffect(() => {
        if (!isFocused) return
        const initialPnlMap = {}
        positions.forEach((item) => {
            initialPnlMap[item.id] = item.marginMode === 1 ? parseFloat(item.pnl || 0) : 0
        })
        pnlMapRef.current = initialPnlMap

        // 计算初始总盈亏
        const total = Object.values(initialPnlMap).reduce((sum, val) => sum + val, 0)

        cacleRealtimePnlAndBalance(total)
        console.log('total', total)

        // 清理定时器
        return () => {
            if (updateTimerRef.current) {
                clearTimeout(updateTimerRef.current)
            }
        }
    }, [positions.length, isFocused, cacleRealtimePnlAndBalance])

    const handlePnLUpdate = useCallback(
        (positionId, newPnL) => {
            pnlMapRef.current[positionId] = newPnL
            pendingUpdateRef.current = true

            if (updateTimerRef.current) {
                clearTimeout(updateTimerRef.current)
            }

            updateTimerRef.current = setTimeout(() => {
                const total = Object.values(pnlMapRef.current).reduce((sum, val) => sum + val, 0)
                cacleRealtimePnlAndBalance(total)

                pendingUpdateRef.current = false
            }, 800)
        },
        [cacleRealtimePnlAndBalance],
    )

    if (positions.length === 0) return <EmptyDataComponent showEmpty={true} />

    return (
        <>
            {positions.map((item) => (
                <PositionListItem
                    key={item.id}
                    item={item}
                    t={t}
                    onPnLUpdate={handlePnLUpdate}
                    handleClose={handleClose}
                    handleClosePosition={handleClosePosition}
                    handleShare={handleShare}
                />
            ))}
        </>
    )
}
