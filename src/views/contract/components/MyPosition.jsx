import React, { useEffect, useState, useCallback, useRef } from 'react'
import { View, Pressable } from 'react-native'
import ContractStopProfitDialog from '@/views/contract/components/ContractStopProfitDialog'
import ContractPositionDialog from '@/views/contract/components/ContractPositionDialog'
import ContractAdjustMarginDialog from '@/views/contract/components/ContractAdjustMarginDialog'
import ShareModal from '@/components/ShareModal'
import { HStack } from '@/components/ui'
import { pubSub } from '@/views/contract/utils/pubsub'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { truncateDecimals } from '@/utils/utils.js'
import Icon from '../../../components/Icon'
import { createStockContractOrder } from '@/api/contract.js'
import { useToast } from '@/hooks/useToast.jsx'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import { jsTheme } from '@/theme/jstheme'
import { useIsFocused } from '@react-navigation/native'
import { proportStyles } from '@/styles/proportStyles'
import navigation from '@/navigation/navigation'
import AppText from '@/components/AppText'
import ShareIcon from '@/assets/icon/trade/ShareIcon'
import { proportionalScale } from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)
// PositionListItem 不再订阅实时数据，只负责展示
// 实时数据由父组件统一订阅后通过 props 传入
const PositionListItem = React.memo(
    ({
        item,
        t,
        theme,
        handleClose,
        handleClosePosition,
        handleShare,
        realtimePnl,
        realtimeRate,
        realtimeMarkPrice,
    }) => {
        const pnlVal = realtimePnl ?? parseFloat(item.pnl || 0)
        const rateVal = realtimeRate ?? parseFloat(item.rateReturn || 0)
        const markPriceVal = realtimeMarkPrice ?? parseFloat(item.markPrice || 0)

        const upColor = jsTheme[theme].colorTextUp
        const downColor = jsTheme[theme].colorTextDown
        const neutralColor = jsTheme[theme].colorText

        const formatPnl = (value) => {
            const absValue = Math.abs(value)
            if (value === 0) return '$0'
            return value > 0 ? `$${absValue.toFixed(2)}` : `-$${absValue.toFixed(2)}`
        }

        const formatRate = (value) => {
            const absValue = Math.abs(value)
            if (value === 0) return '0%'
            return value > 0 ? `+${absValue.toFixed(2)}%` : `-${absValue.toFixed(2)}%`
        }

        const handleClickSymbol = (symbol, coType) => {
            const filterSymbol = coType === 1 ? String(symbol).replace('USDT', '') : symbol
            navigation.navigate('ContractDetails', {
                symbol: filterSymbol,
            })
        }

        return (
            <View
                className="bg-[--color-background-primary50]"
                style={[proportStyles.p12, proportStyles.mb10, proportStyles.br16]}
            >
                <View
                    className="flex-row items-center justify-between"
                    style={[proportStyles.mb10]} // style={{ backgroundColor: 'red' }}
                >
                    <Pressable
                        onPress={() => handleClickSymbol(item.symbol, item.coType)}
                        className="flex-row items-center"
                        style={[proportStyles.gap8]}
                    >
                        <View
                            className={`bg-[${item.longFlag === 1 ? '--color-text-up' : '--color-text-down'}]`}
                            style={[proportStyles.pb2, proportStyles.ph4, proportStyles.br4]}
                        >
                            <AppText
                                fontFamily="medium"
                                className="text-[#fff] text-center font-[600]"
                                style={proportStyles.fs12}
                            >
                                {item.longFlag == 1
                                    ? t('stonks_open_long')
                                    : t('stonks_open_short')}
                            </AppText>
                        </View>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[500]"
                            style={proportStyles.fs14}
                            useFontForAllLanguages
                        >
                            {item.coType === 1 ? item.symbol + 'USDT' : item.symbol}
                        </AppText>
                        <View
                            style={[proportStyles.pv2, proportStyles.ph6, proportStyles.br4]}
                            className="bg-[--color-bg-perpetual-t16]"
                        >
                            <AppText
                                useFontForAllLanguages
                                fontFamily="medium"
                                className="text-[--color-text-perpetual] text-center font-[400]"
                                style={proportStyles.fs12}
                            >
                                {t('trade_pricelist_subtab_perpetual')}
                            </AppText>
                        </View>
                        <View
                            style={[proportStyles.ph6, proportStyles.pv2, proportStyles.br4]}
                            className={`${item.longFlag === 1 ? 'bg-[--color-bg-green-t12]' : 'bg-[--color-bg-orange-t12]'}`}
                        >
                            <AppText
                                fontFamily="medium"
                                style={proportStyles.fontSize12}
                                useFontForAllLanguages
                                className={`text-[${item.longFlag === 1 ? '--color-text-up' : '--color-text-down'}] font-[500]`}
                            >
                                {item.marginMode === 1
                                    ? t('trade_charts_subtitle_riskreward_crossposition')
                                    : t('trade_charts_subtitle_riskreward_isoposition')}
                                {item.leverage + 'X'}
                            </AppText>
                        </View>
                    </Pressable>
                    <Pressable
                        className="flex self-center"
                        hitSlop={8}
                        onPress={() => handleShare(item)}
                    >
                        <ShareIcon size={scaleUp(16)} />
                    </Pressable>
                </View>

                <View className="flex-row items-center justify-between py-1">
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-subtle] font-[400]"
                        style={proportStyles.fs12}
                    >
                        {t('stonks_unrealized_pnl')}
                    </AppText>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-subtle] font-[400]"
                        style={proportStyles.fs12}
                    >
                        {t('stonks_share_modal_rate')}
                    </AppText>
                </View>

                <View className="flex-row items-center justify-between py-1">
                    <AppText
                        fontFamily="medium"
                        useFontForAllLanguages
                        style={{
                            padding: 0,
                            width: 120,
                            ...proportStyles.fs16,
                            fontWeight: '600',
                            color: pnlVal > 0 ? upColor : pnlVal < 0 ? downColor : neutralColor,
                        }}
                    >
                        {formatPnl(pnlVal)}
                    </AppText>
                    <AppText
                        fontFamily="medium"
                        useFontForAllLanguages
                        style={{
                            padding: 0,
                            width: 120,
                            textAlign: 'right',
                            ...proportStyles.fs16,
                            fontWeight: '600',
                            color: rateVal > 0 ? upColor : rateVal < 0 ? downColor : neutralColor,
                        }}
                    >
                        {formatRate(rateVal)}
                    </AppText>
                </View>

                <View className="flex-row items-center justify-between py-1">
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-subtle] font-[400]"
                        style={proportStyles.fs12}
                    >
                        {t('commonall_enterfield_text_amount_ccy')}
                    </AppText>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-subtle] font-[400]"
                        style={proportStyles.fs12}
                    >
                        {t('stonks_margin')}
                    </AppText>
                </View>
                <View className="flex-row items-center justify-between py-1">
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text] font-[600]"
                        useFontForAllLanguages
                    >
                        {truncateDecimals(item.nowAmtTotal, 2) + ' USDT'}
                    </AppText>
                    <View className="flex-row items-center gap-1">
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[600]"
                            useFontForAllLanguages
                        >
                            {item.posMargin}
                        </AppText>
                        {item.marginMode === 2 && (
                            <Pressable onPress={() => handleClose(item, 'adjustMargin')}>
                                <Icon
                                    size={proportStyles.w24.width}
                                    color="--color-text"
                                    icon="&#xe602;"
                                />
                            </Pressable>
                        )}
                    </View>
                </View>
                <View className="flex-row items-center justify-between py-1">
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-subtle] font-[400]"
                        style={proportStyles.fs12}
                    >
                        {t('stonks_opening_prices')}
                    </AppText>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-subtle] font-[400]"
                        style={proportStyles.fs12}
                    >
                        {t('stonks_mark_price')}
                    </AppText>
                </View>

                <View className="flex-row items-center justify-between py-1">
                    <AppText
                        fontFamily="medium"
                        style={[proportStyles.fs14]}
                        className="text-[--color-text] font-[600]"
                        useFontForAllLanguages
                    >
                        {item.avgPrice}
                    </AppText>
                    <AppText
                        fontFamily="medium"
                        style={[proportStyles.fs14, { width: 120, textAlign: 'right' }]}
                        className="text-[--color-text] font-[600]"
                        useFontForAllLanguages
                    >
                        {markPriceVal.toFixed(item?.pricePrecision ?? 2)}
                    </AppText>
                </View>

                <View className="flex-row items-center justify-between py-1">
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-subtle] font-[400]"
                        style={proportStyles.fs12}
                    >
                        {t('stonks_liquidation_price')}
                    </AppText>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-subtle] font-[400]"
                        style={proportStyles.fs12}
                    >
                        {t('trade_stop_order_chart_tp_sl_quick_add_tp') +
                            '/' +
                            t('trade_stop_order_chart_tp_sl_quick_add_sl')}
                    </AppText>
                </View>

                <View className="flex-row items-center justify-between py-1">
                    <AppText
                        fontFamily="medium"
                        useFontForAllLanguages
                        className="text-[--color-text] font-[600]"
                    >
                        {item.liqPrice}
                    </AppText>
                    <View className="flex-row items-center gap-1">
                        <AppText
                            fontFamily="medium"
                            useFontForAllLanguages
                            className="text-[--color-text-subtle] font-[600]"
                        >
                            {(item.profitPrice == 0 ? '--' : item.profitPrice) +
                                ' / ' +
                                (item.lossPrice == 0 ? '--' : item.lossPrice)}
                        </AppText>
                        <Pressable
                            hitSlop={{
                                top: proportStyles.mt30.marginTop,
                                bottom: proportStyles.mb30.marginBottom,
                                left: proportStyles.ml30.marginLeft,
                                right: proportStyles.mr30.marginRight,
                            }}
                            onPress={() => handleClose(item, 'setStopProfit')}
                        >
                            <Icon
                                size={proportStyles.w24.width}
                                color="--color-text"
                                icon="&#xe630;"
                            />
                        </Pressable>
                    </View>
                </View>
                <HStack className="items-center justify-between pt-2">
                    <Pressable
                        onPress={() => handleClosePosition(item)}
                        className="bg-[--color-background-primary100]"
                        style={[styles.halfButton, proportStyles.br8, proportStyles.p12]}
                    >
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] leading-normal text-center"
                            style={proportStyles.fs14}
                        >
                            {t('stonks_oneClick_close')}
                        </AppText>
                    </Pressable>
                    <Pressable
                        onPress={() => handleClose(item, 'stopLoss')}
                        className="bg-[--color-background-primary100]"
                        style={[styles.halfButton, proportStyles.br8, proportStyles.p12]}
                    >
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] leading-normal text-center"
                            style={proportStyles.fs14}
                        >
                            {t('trade_stop_order_chart_tp_sl_hover_close')}
                        </AppText>
                    </Pressable>
                </HStack>
            </View>
        )
    },
)

const styles = {
    halfButton: {
        width: '48%',
    },
}

export default function MyPosition({
    handleDataEmpty,
    cacleRealtimePnlAndBalance,
    positions,
    myPositionList,
    stopProfitOnChange,
}) {
    const stopProfitRef = useRef(null)
    const closeThePositionRef = useRef(null)
    const adjustMarginRef = useRef(null)
    const shareDialogRef = useRef(null)
    const { t } = useTranslation()
    const toast = useToast()
    const theme = useSelector((state) => state.user.theme)
    const isFocused = useIsFocused()

    // 存放计算好的实时数据，key 为 position.id
    // { [id]: { pnl: number, rate: number, markPrice: number } }
    const realtimeDataRef = useRef({})
    const [realtimeSnapshot, setRealtimeSnapshot] = useState({})

    // 用 ref 追踪最新 positions，避免订阅 useEffect 因 positions 变化频繁重建
    const positionsRef = useRef(positions)
    useEffect(() => {
        positionsRef.current = positions
    }, [positions])

    // 用 ref 追踪最新的回调，同理避免重建订阅
    const cacleRealtimePnlRef = useRef(cacleRealtimePnlAndBalance)
    useEffect(() => {
        cacleRealtimePnlRef.current = cacleRealtimePnlAndBalance
    }, [cacleRealtimePnlAndBalance])

    // 统一订阅一次 RealTimeData，计算所有持仓的实时数值
    useEffect(() => {
        if (!isFocused) return

        const unsubscribe = pubSub.subscribe(
            'RealTimeData',
            (realTimeData) => {
                if (!realTimeData?.mark_prices) return

                let crossPnlTotal = 0

                positionsRef.current.forEach((item) => {
                    const newMarkPrice = parseFloat(realTimeData.mark_prices[item.symbol])
                    if (!newMarkPrice) return

                    const avgPrice = parseFloat(item.avgPrice)
                    const quantity = parseFloat(item.nowVolTotal)
                    const usedMargin = parseFloat(item.posMargin)
                    const isLong = item.longFlag === 1

                    const priceDiff = isLong ? newMarkPrice - avgPrice : avgPrice - newMarkPrice
                    const unrealizedPnL = priceDiff * quantity
                    const returnRate = usedMargin > 0 ? (unrealizedPnL / usedMargin) * 100 : 0

                    realtimeDataRef.current[item.id] = {
                        pnl: unrealizedPnL,
                        rate: returnRate,
                        markPrice: newMarkPrice,
                    }
                    realtimeDataRef.current._lastUpdated = Date.now()

                    // 全仓模式累计盈亏，用于更新账户余额显示
                    if (item.marginMode === 1) {
                        crossPnlTotal += unrealizedPnL
                    }
                })

                cacleRealtimePnlRef.current(crossPnlTotal)
            },
            { immediate: false },
        )

        // 只有ws 推送时才会更新 每 500ms 把 ref 里的数据刷新到 state，触发子组件渲染
        let lastFlushTime = 0
        const batchTimer = setInterval(() => {
            const lastUpdate = realtimeDataRef.current?._lastUpdated ?? 0
            if (lastUpdate <= lastFlushTime) return
            lastFlushTime = lastUpdate
            setRealtimeSnapshot({ ...realtimeDataRef.current })
        }, 500)

        return () => {
            unsubscribe()
            clearInterval(batchTimer)
        }
    }, [isFocused])

    // 进页面 / 持仓数量变化时，用接口返回的初始盈亏推算一次账户余额
    useEffect(() => {
        if (!isFocused) return

        let initialCrossPnl = 0
        positions.forEach((item) => {
            if (item.marginMode === 1) {
                initialCrossPnl += parseFloat(item.pnl || 0)
            }
        })
        cacleRealtimePnlAndBalance(initialCrossPnl)
    }, [positions.length, isFocused, cacleRealtimePnlAndBalance])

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
                    closeThePositionRef.current?.open(currentPosition, () => {
                        stopProfitOnChange?.()
                        myPositionList?.()
                    })
                    break
            }
        },
        [stopProfitOnChange, myPositionList],
    )

    const handleClosePosition = useCallback(
        async (currentPosition) => {
            const params = {
                symbol: currentPosition?.symbol,
                posId: currentPosition?.id,
                orderType: 2,
                openType: 2,
                side: currentPosition.longFlag,
                vol: currentPosition.nowVolTotal,
                coType: currentPosition.coType,
            }

            try {
                await createStockContractOrder(params)
                myPositionList()
                toast.show({
                    message: t('stonks_closing_successful'),
                    type: 'success',
                })
            } catch (err) {
                console.error('平仓失败:', err)
                toast.show({
                    message: '平仓失败',
                    type: 'error',
                })
            }
        },
        [toast, myPositionList, t],
    )

    const handleShare = useCallback((item) => {
        // console.log('item', item)
        shareDialogRef.current?.open({
            ...item,
            // entrance: 'myPosition',
            type: 'futures',
        })
    }, [])

    if (positions.length === 0)
        return <EmptyDataComponent customText={t('common_no_related_data')} showEmpty={true} />

    return (
        <>
            {positions.map((item) => {
                const rt = realtimeSnapshot[item.id]
                return (
                    <PositionListItem
                        key={item.id}
                        item={item}
                        t={t}
                        theme={theme}
                        handleClose={handleClose}
                        handleClosePosition={handleClosePosition}
                        handleShare={handleShare}
                        realtimePnl={rt?.pnl}
                        realtimeRate={rt?.rate}
                        realtimeMarkPrice={rt?.markPrice}
                    />
                )
            })}
            <ContractStopProfitDialog ref={stopProfitRef} />
            <ContractPositionDialog ref={closeThePositionRef} />
            <ContractAdjustMarginDialog ref={adjustMarginRef} />
            <ShareModal ref={shareDialogRef} />
        </>
    )
}
