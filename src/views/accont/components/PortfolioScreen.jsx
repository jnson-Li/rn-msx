import React, { useEffect, useState, useCallback } from 'react'
import {
    View,
    Text,
    FlatList,
    StyleSheet,
    Dimensions,
    TouchableOpacity,
    TextInput,
    Platform,
    Pressable,
} from 'react-native'
import { Share } from '@/assets/icon'
import { useTranslation } from 'react-i18next'
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withSpring,
    useDerivedValue,
    useAnimatedProps,
    useAnimatedScrollHandler,
    runOnJS,
    useAnimatedRef,
    scrollTo,
} from 'react-native-reanimated'
import Blurred3DBadge from '@/components/Blurred3DImage'
import { useSelector, useDispatch } from 'react-redux'
import { pubSub } from '@/views/contract/utils/pubsub'
import { jsTheme } from '@/theme/jstheme'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import navigation from '@/navigation/navigation'
import { truncateDecimals } from '@/utils/utils.js'
import USDTICON from '@/assets/images/chain-logo/USDT.png'
import {
    scale,
    moderateScale,
    verticalScale,
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)
import { proportStyles } from '@/styles/proportStyles'
const screenHeight = Dimensions.get('window').height
const AnimatedTextInput = Animated.createAnimatedComponent(TextInput)
const styles = StyleSheet.create({
    cardBox: {
        paddingHorizontal: scale(14),
    },
    animatedPriceText: {
        padding: 0,
        fontSize: Math.max(12, moderateScale(14, 0.2)),
        fontWeight: '500',
    },
    animatedPnlText: {
        padding: 0,
        fontSize: Math.max(12, moderateScale(14, 0.2)),
        fontWeight: '500',
        textAlign: 'right',
    },
    animatedRateText: {
        padding: 0,
        fontSize: Math.max(11, moderateScale(12, 0.2)),
        fontWeight: '500',
        textAlign: 'right',
    },
    tabChip: {
        borderRadius: scale(100),
        minHeight: verticalScale(30),
        paddingHorizontal: scale(12),
    },
    iconWrapper: {
        width: scaleUp(38),
        height: scaleUp(38),
        marginRight: scaleUp(8),
        borderRadius: scaleUp(999),
        overflow: 'visible',
    },
})

const RWAStock = ({ item }) => {
    const { t } = useTranslation()
    const showBalance = useSelector((state) => state.user.showBalance)
    const handleClickSymbol = (symbol, type) => {
        navigation.navigate('Stonks100ChartDetailsV2', {
            symbol: symbol,
        })
    }
    return (
        <View
            className={`flex-col pb-[20px]  border-b border-[--color-border-line]`}
            // style={[{ backgroundColor: 'red' }]}
        >
            {/* 头部 */}
            <Pressable
                onPress={() => handleClickSymbol(item.symbol, item.type)}
                className="flex-row pb-[12px]"
            >
                {/* left */}
                <View className="flex-row items-center flex-1 gap-3">
                    {/* <View
                        className="bg-[--color-text]"
                        style={{
                            width: 30,
                            height: 30,
                            borderRadius: '50%',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Text className="text-[14px] font-[500] text-[--bg-color] text-center">
                            {String(item.symbol).slice(0, 1)}
                        </Text>                 
                    </View> */}
                    <View
                        className="items-center justify-center bg-[--color-background-primary100]"
                        style={styles.iconWrapper}
                    >
                        <Blurred3DBadge
                            src={item.symbol == 'USDT' ? USDTICON : item.icon}
                            symbol={item.symbol}
                            product={item.product}
                            containerSize={scaleUp(30)}
                            size={scaleUp(22)}
                        />
                    </View>

                    <View className="flex-col gap-1">
                        <View className="flex flex-row items-center">
                            <Text
                                style={proportStyles.fontSize15}
                                className="font-[600] text-[--color-text]"
                            >
                                {item.symbol + '.M'}
                            </Text>
                            <Text className="text-[12px] font-[500] text-[--color-text-subtle]">
                                {' '}
                                /USDT
                            </Text>
                        </View>
                        {/* <View className="flex-row gap-1">
                            <Text className="text-[12px] font-[500] text-[--color-text-subtle]">
                                买入/做多{' '}
                            </Text>
                            <Text className="text-[12px] font-[500] text-[--color-text]">10X</Text>
                        </View> */}
                    </View>
                </View>
                {/* right */}
                {/* <TouchableOpacity className="flex justify-end mt-1" hitSlop={10}>
                    <Share size={20} />
                </TouchableOpacity> */}
            </Pressable>
            <View className="flex-col gap-3 mt-2">
                <View className="flex-row justify-between">
                    <View className="flex-col gap-1">
                        <Text
                            style={proportStyles.fontSize13}
                            className=" font-[400] text-[--color-text-subtle]"
                        >
                            {t('investment_balance')}
                        </Text>
                        <Text
                            style={proportStyles.fontSize15}
                            className=" font-[500] text-[--color-text]"
                        >
                            {showBalance ? (
                                <Text className="text-[--color-text]">***</Text>
                            ) : (
                                item.balance
                            )}
                        </Text>
                        <Text
                            style={proportStyles.fontSize13}
                            className=" font-[500] text-[--color-text-subtle]"
                        >
                            {showBalance ? (
                                <Text className="text-[--color-text]">***</Text>
                            ) : (
                                '$' + item.amtTotal
                            )}
                        </Text>
                    </View>
                    <View className="flex-col items-end gap-1">
                        <Text
                            style={proportStyles.fontSize13}
                            className=" font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_unrealized_profit_loss')}
                        </Text>
                        <Text
                            style={proportStyles.fontSize15}
                            className="text-[14px] font-[500] text-[--color-text]"
                        >
                            {showBalance ? (
                                <Text className="text-[--color-text]">***</Text>
                            ) : item?.pnlAmt > 0 ? (
                                item?.pnlAmt
                            ) : item?.pnlAmt < 0 ? (
                                `${item?.pnlAmt}`
                            ) : (
                                '0.00'
                            )}
                        </Text>
                        <Text
                            style={proportStyles.fontSize13}
                            className={` font-[500] ${item?.pnlRatio > 0 ? 'text-[--color-text-up]' : item?.pnlRatio < 0 ? 'text-[--color-text-down]' : 'text-[--color-text-subtle]'}`}
                        >
                            {showBalance ? (
                                <Text className="text-[--color-text]">***</Text>
                            ) : item?.pnlRatio > 0 ? (
                                `+${item?.pnlRatio}%`
                            ) : item?.pnlRatio < 0 ? (
                                `${item?.pnlRatio}%`
                            ) : (
                                '0%'
                            )}
                        </Text>
                    </View>
                </View>
                <View className="flex-row justify-between">
                    <View className="flex-col gap-1">
                        <Text
                            style={proportStyles.fontSize13}
                            className=" font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_latest_price')}
                        </Text>
                        <Text
                            style={proportStyles.fontSize15}
                            className="text-[14px] font-[500] text-[--color-text]"
                        >
                            {showBalance ? (
                                <Text className="text-[--color-text]">***</Text>
                            ) : (
                                '$' + item.price
                            )}
                            <Text
                                className={`${item?.pnlRatio > 0 ? 'text-[--color-text-up]' : item?.pnlRatio < 0 ? 'text-[--color-text-down]' : 'text-[--color-text-subtle]'}`}
                            >
                                {showBalance ? (
                                    <Text className="text-[--color-text]">***</Text>
                                ) : (
                                    `(${
                                        item?.pnlRatio > 0
                                            ? `+${item?.pnlRatio}%`
                                            : item?.pnlRatio < 0
                                              ? `${item?.pnlRatio}%`
                                              : '0%'
                                    })`
                                )}
                            </Text>
                        </Text>
                    </View>
                    <View className="flex-col items-end gap-1">
                        <Text
                            style={proportStyles.fontSize13}
                            className=" font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_cost_price')}
                        </Text>
                        <Text
                            style={proportStyles.fontSize15}
                            className="font-[500] text-[--color-text]"
                        >
                            {showBalance ? (
                                <Text className="text-[--color-text]">***</Text>
                            ) : item?.costPrice == 0 || item?.costPrice ? (
                                `$${item?.costPrice}`
                            ) : (
                                '--'
                            )}
                        </Text>
                    </View>
                </View>
            </View>
            {/* <View className='p'></View> */}
        </View>
    )
}

const RWAContract = ({ item, handleShare }) => {
    const { t } = useTranslation()
    const pnlValue = useSharedValue(parseFloat(item.pnl || 0))
    const rateValue = useSharedValue(parseFloat(item.rateReturn || 0))
    const markPriceValue = useSharedValue(parseFloat(item.markPrice || 0))
    const [pnlDisplayValue, setPnlDisplayValue] = useState(parseFloat(item.pnl || 0))
    const [rateDisplayValue, setRateDisplayValue] = useState(parseFloat(item.rateReturn || 0))
    const theme = useSelector((state) => state.user.theme)
    const showBalance = useSelector((state) => state.user.showBalance)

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
        runOnJS(handleShare)(shareData)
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

    return (
        <View
            className="flex-col pb-[20px] border-b border-[--color-border-line]"
            // style={styles.cardBox}
        >
            {/* 头部 */}
            <View className="flex-row items-center justify-between">
                <Pressable
                    onPress={() => handleClickSymbol(item.symbol, item.coType)}
                    className="flex-row items-center gap-[8px] mb-[10px]"
                >
                    <View
                        className={`pb-[2px] pt-[1px] px-[4px] bg-[${item.longFlag === 1 ? '--color-text-up' : '--color-text-down'}] rounded-[4px]`}
                    >
                        <Text className="text-[#fff] text-center text-[12px] font-[600]">
                            {item.longFlag == 1 ? t('stonks_open_long') : t('stonks_open_short')}
                        </Text>
                    </View>
                    <Text className="text-[--color-text] text-[14px] font-[500]">
                        {item.coType === 1 ? item.symbol + 'USDT' : item.symbol}
                    </Text>
                    <View
                        style={[
                            proportStyles.paddingVertica2,
                            proportStyles.paddingHorizonta4,
                            // { backgroundColor: 'red' },
                        ]}
                        className="rounded-[4px]"
                    >
                        <Text
                            style={proportStyles.fontSize12}
                            className={`text-[${item.longFlag === 1 ? '--color-text-up' : '--color-text-down'}] font-[500]`}
                        >
                            {item.marginMode === 1
                                ? t('trade_charts_subtitle_riskreward_crossposition')
                                : t('trade_charts_subtitle_riskreward_isoposition')}
                            {item.leverage + 'X'}
                        </Text>
                    </View>
                </Pressable>
            </View>
            <View className="flex-col gap-[12px] mt-2">
                <View className="flex-row justify-between">
                    <View className="flex-col gap-1">
                        <Text
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_unrealized_pnl')}
                        </Text>
                        <Text
                            style={{
                                padding: 0,
                                width: 120,
                                // fontSize: scale(18),
                                fontWeight: '700',
                                ...proportStyles.fontSize15,
                                color:
                                    pnlDisplayValue > 0
                                        ? upColor
                                        : pnlDisplayValue < 0
                                          ? downColor
                                          : neutralColor,
                            }}
                        >
                            {showBalance ? (
                                <Text className="text-[--color-text]">***</Text>
                            ) : (
                                formatPnl(pnlDisplayValue)
                            )}
                        </Text>
                    </View>
                    <View className="flex-col items-end gap-1">
                        <Text
                            style={proportStyles.fontSize13}
                            className=" font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_return_rate')}
                        </Text>
                        <Text
                            style={{
                                padding: 0,
                                width: 120,
                                textAlign: 'right',
                                // fontSize: scale(18),
                                ...proportStyles.fontSize15,
                                fontWeight: '700',
                                color:
                                    rateDisplayValue > 0
                                        ? upColor
                                        : rateDisplayValue < 0
                                          ? downColor
                                          : neutralColor,
                            }}
                        >
                            {showBalance ? (
                                <Text className="text-[--color-text]">***</Text>
                            ) : (
                                formatRate(rateDisplayValue)
                            )}
                        </Text>
                    </View>
                </View>
                <View className="flex-row justify-between">
                    <View className="flex-col gap-1">
                        <Text
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('commonall_enterfield_text_amount_ccy')}
                        </Text>
                        <Text
                            style={proportStyles.fontSize15}
                            className="font-[400] text-[--color-text]"
                        >
                            {showBalance ? (
                                <Text className="text-[--color-text]">***</Text>
                            ) : (
                                truncateDecimals(item.nowAmtTotal, 2) + ' USD'
                            )}
                        </Text>
                    </View>
                    <View className="flex-col items-end gap-1">
                        <Text
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_margin')}
                        </Text>
                        <Text
                            style={proportStyles.fontSize15}
                            className="font-[400] text-[--color-text]"
                        >
                            {showBalance ? (
                                <Text className="text-[--color-text]">***</Text>
                            ) : (
                                item.posMargin
                            )}
                        </Text>
                    </View>
                </View>

                <View className="flex-row justify-between">
                    <View className="flex-col gap-1">
                        <Text
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_opening_prices')}
                        </Text>
                        <Text
                            style={proportStyles.fontSize15}
                            className="font-[400] text-[--color-text]"
                        >
                            {showBalance ? (
                                <Text className="text-[--color-text]">***</Text>
                            ) : (
                                item.avgPrice
                            )}
                        </Text>
                    </View>
                    <View className="flex-col items-end gap-1">
                        <Text
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_mark_price')}
                        </Text>
                        {showBalance ? (
                            <Text
                                style={proportStyles.fontSize15}
                                className="font-[400] text-[--color-text] text-right"
                            >
                                ***
                            </Text>
                        ) : (
                            <AnimatedTextInput
                                className="text-[--color-text] text-[14px] font-bold"
                                editable={false}
                                style={{
                                    padding: 0,
                                    width: 120,
                                    textAlign: 'right',
                                    ...proportStyles.fontSize15,
                                }}
                                animatedProps={markPriceAnimatedProps}
                                defaultValue={formatPrice(parseFloat(item.markPrice || 0))}
                            ></AnimatedTextInput>
                        )}
                    </View>
                </View>
                <View className="flex-row justify-between">
                    <View className="flex-col gap-1">
                        <Text
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_liquidation_price')}
                        </Text>
                        <Text
                            style={proportStyles.fontSize15}
                            className="font-[400] text-[--color-text]"
                        >
                            {showBalance ? (
                                <Text className="text-[--color-text]">***</Text>
                            ) : (
                                item.liqPrice
                            )}
                        </Text>
                    </View>
                    <View className="flex-col items-end gap-1">
                        <Text
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('trade_stop_order_chart_tp_sl_quick_add_tp')}/
                            {t('trade_stop_order_chart_tp_sl_quick_add_sl')}
                        </Text>
                        <Text
                            style={proportStyles.fontSize15}
                            className="font-[500] text-[--color-text]"
                        >
                            {showBalance ? (
                                <Text className="text-[--color-text]">***</Text>
                            ) : (
                                `${item.profitPrice == 0 ? '--' : item.profitPrice} / ${item.lossPrice == 0 ? '--' : item.lossPrice}`
                            )}
                        </Text>
                    </View>
                </View>
            </View>
        </View>
    )
}

export default function PortfolioScreen({
    currentMyPosition,
    currentMystockPosition,
    changeListState,
    setChangeListState,
    handleShare,
}) {
    const { t } = useTranslation()
    const headersTitle = [t('dela_spot'), t('tab_bar_text_contract')]

    // 安全处理
    const positionList = Array.isArray(currentMyPosition)
        ? currentMyPosition
        : currentMyPosition?.posList || []
    const myStockList = Array.isArray(currentMystockPosition)
        ? currentMystockPosition
        : currentMystockPosition || []

    return (
        <View className="flex-1 gap-[20px]">
            <View className="flex-row gap-[10px]">
                {headersTitle.map((item, index) => (
                    <Pressable
                        key={`header-${index}`}
                        onPress={() => setChangeListState(index)}
                        style={[styles.tabChip]}
                        className={`${changeListState === index ? 'bg-[--color-background-primary100]' : ''} px-[12px] h-[30px]  items-center justify-center`}
                    >
                        <Text
                            style={proportStyles.fontSize13}
                            className="font-[500] text-[--color-text] text-center"
                        >
                            {item}
                        </Text>
                    </Pressable>
                ))}
            </View>
            {changeListState === 0 ? (
                myStockList && myStockList.length > 0 ? (
                    myStockList.map((item, index) => (
                        <RWAStock key={`RWAStock-${index}`} item={item} handleShare={handleShare} />
                    ))
                ) : (
                    <View
                        className="items-center justify-center"
                        // style={{ height: '30%' }}
                    >
                        <EmptyDataComponent
                            showEmpty={true}
                            customText={t('common_no_related_data')}
                        />
                    </View>
                )
            ) : null}

            {changeListState === 1 ? (
                positionList && positionList.length > 0 ? (
                    positionList.map((item, index) => (
                        <RWAContract
                            key={`RWAContract-${index}`}
                            item={item}
                            handleShare={handleShare}
                            t={t}
                        />
                    ))
                ) : (
                    <View
                        className="items-center justify-center"
                        // style={{ height: '30%' }}
                    >
                        <EmptyDataComponent
                            showEmpty={true}
                            t={t}
                            customText={t('common_no_related_data')}
                        />
                    </View>
                )
            ) : null}
        </View>
    )
}
