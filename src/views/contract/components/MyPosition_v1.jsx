import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import { View, Text, Pressable, TouchableOpacity, FlatList, TextInput } from 'react-native'
import ContractStopProfitDialog from '@/views/contract/components/ContractStopProfitDialog'
import ContractPositionDialog from '@/views/contract/components/ContractPositionDialog'
import ContractAdjustMarginDialog from '@/views/contract/components/ContractAdjustMarginDialog'
import ContractShareDialog from '@/views/contract/components/ContractShareDialog'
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
import Animated, { useSharedValue, useAnimatedProps } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { jsTheme } from '@/theme/jstheme'
import { useIsFocused } from '@react-navigation/native'
import { proportStyles } from '@/styles/proportStyles'
import navigation from '@/navigation/navigation'
import AppText from '@/components/AppText'

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput)

const PositionListItem = React.memo(
    ({ item, t, handleClose, handleClosePosition, handleShare, onPnLUpdate }) => {
        const pnlValue = useSharedValue(parseFloat(item.pnl || 0))
        const rateValue = useSharedValue(parseFloat(item.rateReturn || 0))
        const markPriceValue = useSharedValue(parseFloat(item.markPrice || 0))
        const [pnlDisplayValue, setPnlDisplayValue] = useState(parseFloat(item.pnl || 0))
        const [rateDisplayValue, setRateDisplayValue] = useState(parseFloat(item.rateReturn || 0))
        const theme = useSelector((state) => state.user.theme)

        const formatPnl = (value) => {
            'worklet'
            const absValue = Math.abs(value)
            if (value === 0) return '$0'
            return value > 0 ? `$${absValue.toFixed(2)}` : `-$${absValue.toFixed(2)}`
        }

        const formatRate = (value) => {
            'worklet'
            const absValue = Math.abs(value)
            if (value === 0) return '0%'
            return value > 0 ? `+${absValue.toFixed(2)}%` : `-${absValue.toFixed(2)}%`
        }

        const formatPrice = (value) => {
            'worklet'
            return value.toFixed(item?.pricePrecision)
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
                setPnlDisplayValue(unrealizedPnL)
                setRateDisplayValue(returnRate)
            })

            return () => unsubscribe()
        }, [item.symbol, item.avgPrice, item.nowVolTotal, item.posMargin])

        useEffect(() => {
            setPnlDisplayValue(parseFloat(item.pnl || 0))
            setRateDisplayValue(parseFloat(item.rateReturn || 0))
            pnlValue.value = parseFloat(item.pnl || 0)
            rateValue.value = parseFloat(item.rateReturn || 0)
        }, [item.pnl, item.rateReturn, pnlValue, rateValue])

        const upColor = jsTheme[theme].colorTextUp
        const downColor = jsTheme[theme].colorTextDown
        const neutralColor = jsTheme[theme].colorText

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
            scheduleOnRN(handleShare, shareData)
        }

        const handleClickSymbol = (symbol, coType) => {
            const filterSymbol = coType === 1 ? String(symbol).replace('USDT', '') : symbol
            navigation.navigate('BottomTabs', {
                screen: 'ContractPage',
                params: {
                    symbol: filterSymbol,
                },
            })
        }
        // console.log('item>>>>>>>>>>>>>>>>', item)
        return (
            <View
                className="bg-[--color-background-primary50]"
                style={[proportStyles.p12, proportStyles.mb10, proportStyles.br16]}
            >
                <View className="flex-row items-center justify-between">
                    <Pressable
                        onPress={() => handleClickSymbol(item.symbol, item.coType)}
                        className="flex-row items-center"
                        style={[proportStyles.gap8, proportStyles.mb10]}
                    >
                        <View
                            className={`bg-[${item.longFlag === 1 ? '--color-text-up' : '--color-text-down'}]`}
                            style={[
                                proportStyles.pb2,
                                // proportStyles.pt0,
                                proportStyles.ph4,
                                proportStyles.br4,
                            ]}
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
                                className={`text-[${item.longFlag === 1 ? '--color-text-up' : '--color-text-down'}] font-[500]`}
                            >
                                {item.marginMode === 1
                                    ? t('trade_charts_subtitle_riskreward_crossposition')
                                    : t('trade_charts_subtitle_riskreward_isoposition')}
                                {item.leverage + 'X'}
                            </AppText>
                        </View>
                        {/* <AppText fontFamily="medium"
                            className={`text-[${item.longFlag === 1 ? '--color-text-up' : '--color-text-down'}] font-[500]`}
                            style={proportStyles.fs14}
                        >
                            {item.marginMode === 1
                                ? t('trade_charts_subtitle_riskreward_crossposition')
                                : t('trade_charts_subtitle_riskreward_isoposition')}
                            {item.leverage + 'X'}
                        </AppText> */}
                    </Pressable>
                    {/* <Pressable hitSlop={50} onPress={handleSharePress}>
                        <Icon size={18} color="--color-text" icon="&#xe606;" />
                    </Pressable> */}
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
                            color:
                                pnlDisplayValue > 0
                                    ? upColor
                                    : pnlDisplayValue < 0
                                      ? downColor
                                      : neutralColor,
                        }}
                    >
                        {formatPnl(pnlDisplayValue)}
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
                            color:
                                rateDisplayValue > 0
                                    ? upColor
                                    : rateDisplayValue < 0
                                      ? downColor
                                      : neutralColor,
                        }}
                    >
                        {formatRate(rateDisplayValue)}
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
                    <AnimatedTextInput
                        className="text-[--color-text]"
                        editable={false}
                        style={[
                            proportStyles.fs14,
                            {
                                padding: 0,
                                width: 120,
                                textAlign: 'right',
                                fontFamily: 'MaisonNeueDemi',
                            },
                        ]}
                        animatedProps={markPriceAnimatedProps}
                        defaultValue={formatPrice(parseFloat(item.markPrice || 0))}
                    ></AnimatedTextInput>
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
                    message: t('stonks_closing_successful'),
                    type: 'success',
                    // duration: 2000,
                    // position: 'top',
                    // offset: -80,
                })
            } catch (err) {
                console.error('平仓失败:', err)
                toast.show({
                    message: '平仓失败',
                    type: 'error',
                    // duration: 2000,
                    // position: 'top',
                    // offset: -80,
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

    if (positions.length === 0)
        return <EmptyDataComponent customText={t('common_no_related_data')} showEmpty={true} />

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
            <ContractStopProfitDialog ref={stopProfitRef} />
            <ContractPositionDialog ref={closeThePositionRef} />
            <ContractAdjustMarginDialog ref={adjustMarginRef} />
            <ContractShareDialog ref={shareDialogRef} />
        </>
    )
}
