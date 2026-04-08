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
    const handleClickSymbol = (symbol, type) => {
        navigation.navigate('Stonks100Details', {
            screen: 'Stonks100Details',
            params: { symbol: symbol },
        })
    }
    return (
        <View
            className="flex-col mb-5 px-[14px] py-[12px] bg-[--background-color-bg-rh] rounded-[10px]"
            style={styles.cardBox}
        >
            {/* 头部 */}
            <Pressable
                onPress={() => handleClickSymbol(item.symbol, item.type)}
                className="flex-row border-b border-[--color-border-line] pb-2"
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
                            <Text className="text-[14px] font-[600] text-[--color-text]">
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
                        <Text className="text-[12px] font-[400] text-[--color-text-subtle]">
                            {t('investment_balance')}
                        </Text>
                        <Text className="text-[14px] font-[500] text-[--color-text]">
                            {item.balance}
                        </Text>
                        <Text className="text-[12px] font-[500] text-[--color-text-subtle]">
                            ${item.amtTotal}
                        </Text>
                    </View>
                    <View className="flex-col items-end gap-1">
                        <Text className="text-[12px] font-[400] text-[--color-text-subtle]">
                            {t('stonks_unrealized_profit_loss')}
                        </Text>
                        <Text className="text-[14px] font-[500] text-[--color-text]">
                            {item?.pnlAmt > 0
                                ? item?.pnlAmt
                                : item?.pnlAmt < 0
                                  ? `${item?.pnlAmt}`
                                  : '0.00'}
                        </Text>
                        <Text
                            className={`text-[12px] font-[500] ${item?.pnlRatio > 0 ? 'text-[--color-text-up]' : item?.pnlRatio < 0 ? 'text-[--color-text-down]' : 'text-[--color-text-subtle]'}`}
                        >
                            {item?.pnlRatio > 0
                                ? `+${item?.pnlRatio}%`
                                : item?.pnlRatio < 0
                                  ? `${item?.pnlRatio}%`
                                  : '0%'}
                        </Text>
                    </View>
                </View>
                <View className="flex-row justify-between">
                    <View className="flex-col gap-1">
                        <Text className="text-[12px] font-[400] text-[--color-text-subtle]">
                            {t('stonks_latest_price')}
                        </Text>
                        <Text className="text-[14px] font-[500] text-[--color-text]">
                            ${item.price}{' '}
                            <Text
                                className={`${item?.pnlRatio > 0 ? 'text-[--color-text-up]' : item?.pnlRatio < 0 ? 'text-[--color-text-down]' : 'text-[--color-text-subtle]'}`}
                            >
                                {`(${
                                    item?.pnlRatio > 0
                                        ? `+${item?.pnlRatio}%`
                                        : item?.pnlRatio < 0
                                          ? `${item?.pnlRatio}%`
                                          : '0%'
                                })`}
                            </Text>
                        </Text>
                    </View>
                    <View className="flex-col items-end gap-1">
                        <Text className="text-[12px] font-[400] text-[--color-text-subtle]">
                            {t('stonks_cost_price')}
                        </Text>
                        <Text className="text-[14px] font-[500] text-[--color-text]">
                            {item?.costPrice == 0 || item?.costPrice ? `$${item?.costPrice}` : '--'}
                        </Text>
                    </View>
                </View>
            </View>
        </View>
    )
}

const RWAContract = ({ item, handleShare }) => {
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)

    // 实时数据动画值
    const pnlValue = useSharedValue(parseFloat(item.pnl || 0))
    const rateValue = useSharedValue(parseFloat(item.rateReturn || 0))
    const markPriceValue = useSharedValue(parseFloat(item.markPrice || 0))

    // 格式化函数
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

    // 获取颜色
    const getColor = (value) => {
        'worklet'
        if (value > 0) return jsTheme[theme].colorTextUp
        if (value < 0) return jsTheme[theme].colorTextDown
        return jsTheme[theme].colorText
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

            const priceDiff = isLong ? newMarkPrice - avgPrice : avgPrice - newMarkPrice
            const unrealizedPnL = priceDiff * quantity
            const returnRate = usedMargin > 0 ? (unrealizedPnL / usedMargin) * 100 : 0

            markPriceValue.value = newMarkPrice
            pnlValue.value = unrealizedPnL
            rateValue.value = returnRate
        })

        return () => unsubscribe()
    }, [item.symbol, item.avgPrice, item.nowVolTotal, item.posMargin])

    // 动画样式
    const pnlAnimatedStyle = useAnimatedStyle(() => ({
        color: getColor(pnlValue.value),
    }))

    const rateAnimatedStyle = useAnimatedStyle(() => ({
        color: getColor(rateValue.value),
    }))

    const pnlText = useDerivedValue(() => formatPnl(pnlValue.value))
    const rateText = useDerivedValue(() => formatRate(rateValue.value))

    const pnlAnimatedProps = useAnimatedProps(() => ({
        text: pnlText.value,
    }))

    const rateAnimatedProps = useAnimatedProps(() => ({
        text: rateText.value,
    }))

    const markPriceAnimatedProps = useAnimatedProps(() => ({
        text: formatPrice(markPriceValue.value),
    }))
    // console.log('item', item)
    const handleSharePress = () => {
        'worklet'
        const shareData = {
            ...item,
            markPrice: formatPrice(markPriceValue.value),
            pnl: formatPrice(pnlValue.value),
            rateReturn: formatPrice(rateValue.value),
        }
        runOnJS(handleShare)(shareData)
    }

    const truncateDecimals = (value, decimals) => {
        return parseFloat(value).toFixed(decimals)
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
            className="flex-col mb-5 px-[14px] py-[12px] bg-[--background-color-bg-rh] rounded-[10px]"
            style={styles.cardBox}
        >
            {/* 头部 */}
            <View className="flex-row border-b border-[--color-border-line] pb-2">
                {/* left */}
                <Pressable
                    onPress={() => handleClickSymbol(item.symbol, item.coType)}
                    className="flex-row items-center flex-1 gap-3"
                >
                    {/* <View style={{ width: 30, height: 30, borderRadius: '50%', backgroundColor: item.longFlag === 1 ? jsTheme[theme].colorTextUp : jsTheme[theme].colorTextDown }} ></View> */}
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
                    <Blurred3DBadge
                        src={item.icon}
                        symbol={item.symbol}
                        containerSize={28}
                        size={28}
                        depth={0}
                        rotateX={0}
                        rotateY={0}
                    />
                    <View className="flex-col gap-1 items-start">
                        <View className="flex-row gap-2 items-center">
                            <Text className="text-[14px] font-[500] text-[--color-text]">
                                {item.coType === 1 ? item.symbol + 'USDT' : item.symbol}
                            </Text>
                            <Text className="text-[--color-text] text-[12px] font-[400]">
                                {t('commonall_filter_dropdown_perpetual')}
                            </Text>
                        </View>

                        <View className="flex-row gap-1">
                            <Text
                                className={`text-[12px] font-[500] text-[${item.longFlag == 1 ? '--color-text-up' : '--color-text-down'}]`}
                            >
                                {item.longFlag == 1 ? t('stonks_buy_long') : t('stonks_sell_short')}
                            </Text>

                            <Text
                                className={`text-[${item.longFlag === 1 ? '--color-text-up' : '--color-text-down'}] text-[12px] font-[500]`}
                            >
                                {item.marginMode === 1
                                    ? t('trade_charts_subtitle_riskreward_crossposition')
                                    : t('trade_charts_subtitle_riskreward_isoposition')}
                                {item.leverage + 'X'}
                            </Text>
                        </View>
                    </View>
                </Pressable>
                {/* right */}
                {/* <TouchableOpacity className="flex justify-end mt-1" hitSlop={10} onPress={() => {}}>
                    <Share size={20} />
                </TouchableOpacity> */}
            </View>
            <View className="flex-col gap-3 mt-2">
                <View className="flex-row justify-between">
                    <View className="flex-col gap-1">
                        <Text className="text-[12px] font-[400] text-[--color-text-subtle]">
                            {t('stonks_opening_prices')}
                        </Text>
                        <Text className="text-[14px] font-[500] text-[--color-text]">
                            ${item.avgPrice}
                        </Text>
                    </View>
                    <View className="flex-col gap-1">
                        <Text className="text-[12px] font-[400] text-[--color-text-subtle]">
                            {t('stonks_mark_price')}
                        </Text>
                        <AnimatedTextInput
                            style={[styles.animatedPriceText, { color: jsTheme[theme].colorText }]}
                            editable={false}
                            animatedProps={markPriceAnimatedProps}
                            defaultValue={formatPrice(parseFloat(item.markPrice || 0))}
                        />
                    </View>
                    <View className="flex-col items-end gap-1">
                        <Text className="text-[12px] font-[400] text-[--color-text-subtle]">
                            {t('stonks_liquidation_price')}
                        </Text>
                        <Text className="text-[14px] font-[500] text-[--color-text]">
                            ${item.liqPrice}
                        </Text>
                    </View>
                </View>
                <View className="flex-row justify-between">
                    <View className="flex-col gap-1">
                        <Text className="text-[12px] font-[400] text-[--color-text-subtle]">
                            持仓数量
                        </Text>
                        <Text className="text-[14px] font-[500] text-[--color-text]">
                            {truncateDecimals(item.nowVolTotal, 6)}
                        </Text>
                        <Text className="text-[12px] font-[500] text-[--color-text-subtle]">
                            ${truncateDecimals(item.nowAmtTotal, 2)}
                        </Text>
                    </View>
                    <View className="flex-col items-end gap-1">
                        <Text className="text-[12px] font-[400] text-[--color-text-subtle]">
                            {t('stonks_realized_pnls')}
                        </Text>
                        <AnimatedTextInput
                            style={[pnlAnimatedStyle, styles.animatedPnlText]}
                            animatedProps={pnlAnimatedProps}
                            editable={false}
                            defaultValue={formatPnl(parseFloat(item.pnl || 0))}
                        />
                        <AnimatedTextInput
                            style={[rateAnimatedStyle, styles.animatedRateText]}
                            animatedProps={rateAnimatedProps}
                            editable={false}
                            defaultValue={formatRate(parseFloat(item.rateReturn || 0))}
                        />
                    </View>
                </View>
                <View className="flex-row justify-between">
                    <View className="flex-col gap-1">
                        <Text className="text-[12px] font-[400] text-[--color-text-subtle]">
                            {t('stonks_margin')}
                        </Text>
                        <Text className="text-[14px] font-[500] text-[--color-text]">
                            ${item.posMargin}
                        </Text>
                    </View>
                    <View className="flex-col gap-1 items-end">
                        <Text className="text-[12px] font-[400] text-[--color-text-subtle]">
                            {t('trade_stop_order_chart_tp_sl_quick_add_tp')}/
                            {t('trade_stop_order_chart_tp_sl_quick_add_sl')}
                        </Text>
                        <Text className="text-[14px] font-[500] text-[--color-text]">
                            {item.profitPrice == 0 ? '--' : item.profitPrice} /{' '}
                            {item.lossPrice == 0 ? '--' : item.lossPrice}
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
        <View className="flex-1 gap-[12px]">
            <View className="flex-row gap-[10px]">
                {headersTitle.map((item, index) => (
                    <TouchableOpacity
                        key={`header-${index}`}
                        onPress={() => setChangeListState(index)}
                        style={styles.tabChip}
                        className={`${changeListState === index ? 'bg-[--color-background-primary100]' : ''} px-[12px] h-[30px]  items-center justify-center`}
                    >
                        <Text className="text-[12px] font-[500] text-[--color-text] text-center">
                            {item}
                        </Text>
                    </TouchableOpacity>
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
