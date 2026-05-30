import React, { useEffect, useState, useCallback } from 'react'
import { View, StyleSheet, Dimensions, TextInput, Pressable } from 'react-native'
import AppText from '@/components/AppText'
import { useTranslation } from 'react-i18next'
import Animated, { useSharedValue, useAnimatedProps } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import Blurred3DBadge from '@/components/Blurred3DImage'
import { useSelector } from 'react-redux'
import { pubSub } from '@/views/contract/utils/pubsub'
import { jsTheme } from '@/theme/jstheme'
import navigation from '@/navigation/navigation'
import { truncateDecimals } from '@/utils/utils.js'
import USDTICON from '@/assets/images/chain-logo/USDT.png'
import { proportStyles } from '@/styles/proportStyles'
const screenHeight = Dimensions.get('window').height
const AnimatedTextInput = Animated.createAnimatedComponent(TextInput)
const getScaledSize = (size) => proportStyles.w1.width * size
const getScaledFontSize = (size) => (proportStyles.fs12.fontSize / 12) * size
const styles = StyleSheet.create({
    animatedPriceText: {
        padding: 0,
        fontSize: Math.max(12, getScaledFontSize(14)),
        fontWeight: '500',
    },
    animatedPnlText: {
        padding: 0,
        fontSize: Math.max(12, getScaledFontSize(14)),
        fontWeight: '500',
        textAlign: 'right',
    },
    animatedRateText: {
        padding: 0,
        fontSize: Math.max(11, getScaledFontSize(12)),
        fontWeight: '500',
        textAlign: 'right',
    },
    iconWrapper: {
        width: getScaledSize(38),
        height: getScaledSize(38),
        marginRight: getScaledSize(8),
        borderRadius: getScaledSize(50),
        overflow: 'visible',
    },
})

export const RWAStock = ({ item, isLast = false }) => {
    const { t } = useTranslation()
    const showBalance = useSelector((state) => state.user.showBalance)
    const handleClickSymbol = (symbol, type) => {
        navigation.navigate('Stonks100ChartDetailsV2', {
            symbol: symbol,
        })
    }
    return (
        <View
            className={`flex-col`}
            // style={[{ backgroundColor: 'red' }]}
        >
            {/* 头部 */}
            <Pressable
                onPress={() => handleClickSymbol(item.symbol, item.type)}
                className="flex-row"
                style={proportStyles.pb12}
            >
                {/* left */}
                <View className="flex-row items-center flex-1" style={proportStyles.gap12}>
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
                        <AppText fontFamily="medium" className="text-[14px] font-[500] text-[--bg-color] text-center" useFontForAllLanguages>
                            {String(item.symbol).slice(0, 1)}
                        </AppText>                 
                    </View> */}
                    <View
                        className="items-center justify-center bg-[--color-background-primary100]"
                        style={styles.iconWrapper}
                    >
                        <Blurred3DBadge
                            src={item.symbol == 'USDT' ? USDTICON : item.icons}
                            symbol={item.symbol}
                            product={item.product}
                            containerSize={getScaledSize(30)}
                            size={getScaledSize(22)}
                        />
                    </View>

                    <View className="flex-col" style={proportStyles.gap4}>
                        <View className="flex flex-row items-center">
                            <AppText
                                fontFamily="medium"
                                style={proportStyles.fontSize15}
                                className="font-[600] text-[--color-text]"
                                useFontForAllLanguages
                            >
                                {item.symbol + '.M'}
                            </AppText>
                            <AppText
                                fontFamily="medium"
                                style={proportStyles.fontSize12}
                                className="font-[500] text-[--color-text-subtle]"
                                useFontForAllLanguages
                            >
                                {' '}
                                / USDT
                            </AppText>
                        </View>
                        {/* <View className="flex-row gap-1">
                            <AppText fontFamily="medium" className="text-[12px] font-[500] text-[--color-text-subtle]">
                                买入/做多{' '}
                            </AppText>
                            <AppText fontFamily="medium" className="text-[12px] font-[500] text-[--color-text]" useFontForAllLanguages>10X</AppText>
                        </View> */}
                    </View>
                </View>
                {/* right */}
                {/* <TouchableOpacity className="flex justify-end mt-1" hitSlop={10}>
                    <Share size={20} />
                </TouchableOpacity> */}
            </Pressable>
            <View className="flex-col" style={[proportStyles.gap12, proportStyles.mt8]}>
                <View className="flex-row justify-between">
                    <View className="flex-col" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className=" font-[400] text-[--color-text-subtle]"
                        >
                            {t('investment_balance')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className=" font-[500] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : (
                                item.balance
                            )}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className=" font-[500] text-[--color-text-subtle]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text-subtle]">
                                    ***
                                </AppText>
                            ) : (
                                '$' + item.amtTotal
                            )}
                        </AppText>
                    </View>
                    <View className="flex-col items-end" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className=" font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_unrealized_profit_loss')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className="text-[14px] font-[500] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : item?.pnlAmt > 0 ? (
                                item?.pnlAmt
                            ) : item?.pnlAmt < 0 ? (
                                `${item?.pnlAmt}`
                            ) : (
                                '0.00'
                            )}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            useFontForAllLanguages
                            className={` font-[500] ${item?.pnlRatio > 0 ? 'text-[--color-text-up]' : item?.pnlRatio < 0 ? 'text-[--color-text-down]' : 'text-[--color-text-subtle]'}`}
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text-subtle]">
                                    ***
                                </AppText>
                            ) : item?.pnlRatio > 0 ? (
                                `+${item?.pnlRatio}%`
                            ) : item?.pnlRatio < 0 ? (
                                `${item?.pnlRatio}%`
                            ) : (
                                '0%'
                            )}
                        </AppText>
                    </View>
                </View>
                <View className="flex-row justify-between">
                    <View className="flex-col" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className=" font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_latest_price')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className="text-[14px] font-[500] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : (
                                '$' + item.price
                            )}
                            {/* <AppText fontFamily="medium"
                                className={`${item?.pnlRatio > 0 ? 'text-[--color-text-up]' : item?.pnlRatio < 0 ? 'text-[--color-text-down]' : 'text-[--color-text-subtle]'}`}
                            >
                                {showBalance ? (
                                    <AppText fontFamily="medium" className="text-[--color-text]">***</AppText>
                                ) : (
                                    `(${
                                        item?.pnlRatio > 0
                                            ? `+${item?.pnlRatio}%`
                                            : item?.pnlRatio < 0
                                              ? `${item?.pnlRatio}%`
                                              : '0%'
                                    })`
                                )}
                            </AppText> */}
                        </AppText>
                    </View>
                    <View className="flex-col items-end" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className=" font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_cost_price')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className="font-[500] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : item?.costPrice == 0 || item?.costPrice ? (
                                `$${item?.costPrice}`
                            ) : (
                                '--'
                            )}
                        </AppText>
                    </View>
                </View>
            </View>
            {!isLast && (
                <View
                    className="bg-[--color-border-line]"
                    style={[proportStyles.h1, proportStyles.mv20]}
                />
            )}
        </View>
    )
}

export const RWAContract = ({ item, handleShare, isLast = false }) => {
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

    return (
        <View
            className="flex-col "
            // style={styles.cardBox}
        >
            {/* 头部 */}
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
                            style={proportStyles.fontSize12}
                            className="text-[#fff] text-center font-[600] leading-normal"
                            useFontForAllLanguages
                        >
                            {item.longFlag == 1 ? t('stonks_open_long') : t('stonks_open_short')}
                        </AppText>
                    </View>
                    <AppText
                        fontFamily="medium"
                        style={proportStyles.fontSize14}
                        className="text-[--color-text] font-[500] leading-normal"
                        useFontForAllLanguages
                    >
                        {item.coType === 1 ? item.symbol + 'USDT' : item.symbol}
                    </AppText>
                    <View
                        style={[proportStyles.ph6, proportStyles.pv2, proportStyles.br4]}
                        className={`${item.longFlag === 1 ? 'bg-[--color-bg-green-t12]' : 'bg-[--color-bg-orange-t12]'}`}
                    >
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize12}
                            className={`text-[${item.longFlag === 1 ? '--color-text-up' : '--color-text-down'}] font-[500]`}
                            useFontForAllLanguages
                        >
                            {item.marginMode === 1
                                ? t('trade_charts_subtitle_riskreward_crossposition')
                                : t('trade_charts_subtitle_riskreward_isoposition')}
                            {item.leverage + 'X'}
                        </AppText>
                    </View>
                </Pressable>
            </View>
            <View className="flex-col" style={[proportStyles.gap12, proportStyles.mt8]}>
                <View className="flex-row justify-between">
                    <View className="flex-col" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_unrealized_pnl')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            useFontForAllLanguages
                            style={{
                                padding: 0,
                                width: getScaledSize(120),
                                // fontSize: scale(18),
                                fontWeight: '600',
                                ...proportStyles.fontSize16,
                                color:
                                    pnlDisplayValue > 0
                                        ? upColor
                                        : pnlDisplayValue < 0
                                          ? downColor
                                          : neutralColor,
                            }}
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : (
                                formatPnl(pnlDisplayValue)
                            )}
                        </AppText>
                    </View>
                    <View className="flex-col items-end" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className=" font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_share_modal_rate')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            useFontForAllLanguages
                            style={{
                                padding: 0,
                                width: getScaledSize(120),
                                textAlign: 'right',
                                // fontSize: scale(18),
                                ...proportStyles.fontSize16,
                                fontWeight: '600',
                                color:
                                    rateDisplayValue > 0
                                        ? upColor
                                        : rateDisplayValue < 0
                                          ? downColor
                                          : neutralColor,
                            }}
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : (
                                formatRate(rateDisplayValue)
                            )}
                        </AppText>
                    </View>
                </View>
                <View className="flex-row justify-between">
                    <View className="flex-col" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className="font-[400]  text-[--color-text-subtle]"
                        >
                            {t('commonall_enterfield_text_amount_ccy')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className="font-[600] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : (
                                truncateDecimals(item.nowAmtTotal, 2) + ' USDT'
                            )}
                        </AppText>
                    </View>
                    <View className="flex-col items-end" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_margin')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className="font-[600] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : (
                                item.posMargin
                            )}
                        </AppText>
                    </View>
                </View>

                <View className="flex-row justify-between">
                    <View className="flex-col" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_opening_prices')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className="font-[600] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : (
                                item.avgPrice
                            )}
                        </AppText>
                    </View>
                    <View className="flex-col items-end" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_mark_price')}
                        </AppText>
                        {showBalance ? (
                            <AppText
                                fontFamily="medium"
                                style={proportStyles.fontSize15}
                                className="font-[600] text-[--color-text] text-right"
                            >
                                ***
                            </AppText>
                        ) : (
                            <AnimatedTextInput
                                className="text-[--color-text] font-[600]"
                                editable={false}
                                style={{
                                    padding: 0,
                                    width: getScaledSize(120),
                                    textAlign: 'right',
                                    fontFamily: 'MaisonNeueDemi',
                                    ...proportStyles.fontSize15,
                                }}
                                animatedProps={markPriceAnimatedProps}
                                defaultValue={formatPrice(parseFloat(item.markPrice || 0))}
                            ></AnimatedTextInput>
                        )}
                    </View>
                </View>
                <View className="flex-row justify-between">
                    <View className="flex-col" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_liquidation_price')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className="font-[600] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : (
                                item.liqPrice
                            )}
                        </AppText>
                    </View>
                    <View className="flex-col items-end" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('trade_stop_order_chart_tp_sl_quick_add_tp')}/
                            {t('trade_stop_order_chart_tp_sl_quick_add_sl')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className="font-[600] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : (
                                `${item.profitPrice == 0 ? '--' : item.profitPrice} / ${item.lossPrice == 0 ? '--' : item.lossPrice}`
                            )}
                        </AppText>
                    </View>
                </View>
            </View>
            {/* 分隔线 */}
            {!isLast && (
                <View
                    className="bg-[--color-border-line]"
                    style={[proportStyles.h1, proportStyles.mv20]}
                />
            )}
        </View>
    )
}

// export default function PortfolioScreen({ handleShare = () => {} }) {
//     const { t } = useTranslation()
//     const isFocused = useIsFocused()

//     // 现货持仓列表：仅在本组件内维护与轮询，避免抬高账户页（index）状态导致无关区域重渲染
//     const [currentMystockPosition, setCurrentMystockPosition] = useState([])
//     // 合约持仓：与原先 index 一致，接口返回对象（含 posList / AcctBalance 等）
//     const [currentMyPosition, setCurrentMyPosition] = useState([])
//     // 0 = 现货列表 / 1 = 合约列表；决定展示哪一段列表以及轮询哪一个接口
//     const [changeListState, setChangeListState] = useState(0)

//     /** 拉取现货持仓（过滤 USDT），写入本地 state */
//     const fetchSpotPositions = useCallback(() => {
//         return stockMySpotPos({ page: 1, pageSize: 100 }).then((res) => {
//             const filtered = (Array.isArray(res?.data?.items) ? res.data.items : []).filter(
//                 (item) => item?.symbol?.toUpperCase() !== 'USDT',
//             )
//             setCurrentMystockPosition(filtered)
//             return res
//         })
//     }, [])

//     /** 拉取合约持仓汇总，写入本地 state */
//     const fetchContractPositions = useCallback(() => {
//         return getStockContractPositions({ page: 1, pageSize: 100 }).then((res) => {
//             const positionData = {
//                 AcctBalance: res?.data.AcctBalance,
//                 balance: res?.data.balance,
//                 pnlTotal: res?.data.pnlTotal,
//                 posList: res?.data.posList || [],
//             }
//             setCurrentMyPosition(positionData)
//             return res
//         })
//     }, [])

//     // 与原先 index 一致：页面聚焦时按当前 tab 轮询（现货 8s / 合约 4s），切换 tab 时切换轮询目标
//     useEffect(() => {
//         if (!isFocused) return

//         let pollFunction
//         let time

//         if (changeListState == 0) {
//             pollFunction = fetchSpotPositions
//             time = 8000
//         } else if (changeListState == 1) {
//             pollFunction = fetchContractPositions
//             time = 4000
//         } else {
//             return
//         }

//         pollFunction()
//         const interval = setInterval(pollFunction, time)
//         return () => clearInterval(interval)
//     }, [changeListState, isFocused])

//     // 与原先 Account 页一致：根据当前合约持仓的 symbol 列表订阅行情（供列表内 pubSub 等使用）
//     useTradingData(currentMyPosition?.posList)

//     const headersTitle = [t('dela_spot'), t('tab_bar_text_contract')]

//     // 安全处理
//     const positionList = Array.isArray(currentMyPosition)
//         ? currentMyPosition
//         : currentMyPosition?.posList || []
//     const myStockList = Array.isArray(currentMystockPosition)
//         ? currentMystockPosition
//         : currentMystockPosition || []

//     return (
//         <View className="flex-1 gap-[20px]">
//             <View className="flex-row gap-[10px]">
//                 {headersTitle.map((item, index) => (
//                     <Pressable
//                         key={`header-${index}`}
//                         onPress={() => setChangeListState(index)}
//                         style={[styles.tabChip]}
//                         className={`${changeListState === index ? 'bg-[--color-background-primary100]' : ''} px-[12px] h-[30px]  items-center justify-center`}
//                     >
//                         <AppText fontFamily="medium"
//                             style={proportStyles.fontSize13}
//                             className="font-[500] text-[--color-text] text-center"
//                         >
//                             {item}
//                         </AppText>
//                     </Pressable>
//                 ))}
//             </View>
//             {changeListState === 0 ? (
//                 myStockList && myStockList.length > 0 ? (
//                     myStockList.map((item, index) => (
//                         <RWAStock key={`RWAStock-${index}`} item={item} handleShare={handleShare} />
//                     ))
//                 ) : (
//                     <View
//                         className="items-center justify-center"
//                         // style={{ height: '30%' }}
//                     >
//                         <EmptyDataComponent
//                             showEmpty={true}
//                             customText={t('common_no_related_data')}
//                         />
//                     </View>
//                 )
//             ) : null}

//             {changeListState === 1 ? (
//                 positionList && positionList.length > 0 ? (
//                     positionList.map((item, index) => (
//                         <RWAContract
//                             key={`RWAContract-${index}`}
//                             item={item}
//                             handleShare={handleShare}
//                             t={t}
//                         />
//                     ))
//                 ) : (
//                     <View
//                         className="items-center justify-center"
//                         // style={{ height: '30%' }}
//                     >
//                         <EmptyDataComponent
//                             showEmpty={true}
//                             t={t}
//                             customText={t('common_no_related_data')}
//                         />
//                     </View>
//                 )
//             ) : null}
//         </View>
//     )
// }
