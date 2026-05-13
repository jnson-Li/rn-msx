import { TouchableOpacity, View, StyleSheet, Pressable, Platform } from 'react-native'
import AppText from '@/components/AppText'
import { memo, useState, useMemo, useEffect, useRef } from 'react'
import Icon from '@/components/Icon'
import EyeIcon from '@/assets/icon/home/EyeIcon'
import {
    truncateDecimalTrimZero,
    formatNumberMany,
    formatNumberWithCommasFixed2,
} from '@/utils/utils'
import { CartesianChart, Line, useChartPressState } from 'victory-native'
import { Circle } from '@shopify/react-native-skia'
import { useAnimatedReaction, useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { assetSnapshot } from '@/api/accont'
import { useIsFocused } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import AlignAndroidText from '@/components/AlignAndroidText'
import { scale, verticalScale, proportionalScale } from '@/utils/size-matters'
import DottedUnderlineText from '@/views/home/components/DottedUnderlineTextNew'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import { proportStyles } from '@/styles/proportStyles'
import { setShowBalance } from '@/store/slices/userslices'
import { ps } from '@/utils/size-matters'

const styles = StyleSheet.create({
    dotted: {
        height: StyleSheet.hairlineWidth,
        marginTop: verticalScale(2),
        borderBottomWidth: 1,
        borderBottomColor: '#383838',
        borderStyle: 'dashed',
    },
    container: {
        marginTop: verticalScale(24),
        gap: scale(4),
    },
    leftColumn: {
        gap: verticalScale(8),
    },
    titleRow: {
        gap: scale(4),
    },
    // 固定槽高：单行大字 + adjustsFontSizeToFit 在槽内缩放，避免整块卡片高度随测量飘动
    balanceRow: {
        // height: verticalScale(40),
        alignSelf: 'stretch',
        justifyContent: 'center',
    },
    balanceTextFill: {
        flex: 1,
    },
    balanceText: {
        fontSize: scale(30),
        lineHeight: scale(30),
    },
    earningsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: verticalScale(2),
        alignSelf: 'stretch',
        minWidth: 0,
    },
    earningsLabelPressable: {
        flexShrink: 0,
    },
    earningsValueWrap: {
        flexShrink: 1,
        minWidth: 0,
    },
    leftWrap: {
        flex: 1,
        minWidth: 0,
    },
    // 无图表时也占位，避免图表显隐导致整卡高度突变、下面入口行「整体上移」
    chartWrap: {
        width: ps(90),
        minHeight: verticalScale(60),
        alignSelf: 'center',
    },
    chartInner: {
        flex: 1,
    },
})

function AssetBalanceCard({ onTipsPress = () => {}, onTodayEarningsPress = () => {} }) {
    // 滑动图标右侧资产跟随变化
    const [displayValue, setDisplayValue] = useState('0.00')
    //专门用于显示总资产是否为 0
    const [apiTotalAsset, setApiTotalAsset] = useState('0.00')
    const [todayEarnings, setTodayEarnings] = useState('$0.00')
    const [todayEarningsPercent, setTodayEarningsPercent] = useState('0.00%')
    const theme = useSelector((state) => state.user.theme)
    const showBalance = useSelector((state) => state.user.showBalance)
    const [chartData, setChartData] = useState([])
    const isFocused = useIsFocused()

    const dispatch = useDispatch()

    const originalEarnings = useSharedValue({ amount: 0, percent: 0 })
    /** 接口返回的最新总资产字符串，供松手恢复使用；避免 useAnimatedReaction 闭包里的 displayValue 过期 */
    const balanceFromApiRef = useRef('0.00')
    /** 与图表 isActive 同步，fetch 时若正在 scrub 则只更新 ref，不覆盖屏幕上的数 */
    const isChartPressActiveRef = useRef(false)
    const prevIsActiveRef = useRef(false)
    /** UI 线程可读，避免 worklet 内读到过期的 isActive（布局变化时误把余额写成曲线上的数） */
    const isChartActiveSV = useSharedValue(false)
    const { state, isActive } = useChartPressState({ x: 0, y: { amount: 0 } })
    const { t, i18n } = useTranslation()

    useEffect(() => {
        isChartPressActiveRef.current = isActive
        isChartActiveSV.value = isActive
    }, [isActive])

    // 仅在按压图表时跟随 Y；用 SharedValue 判断按压态，避免闭包/重绘不同步
    useAnimatedReaction(
        () => state.y.amount.value.value,
        (currentValue) => {
            if (!isChartActiveSV.value) return
            if (!Number.isFinite(currentValue)) return
            scheduleOnRN(setDisplayValue, currentValue.toFixed(2))
        },
    )

    const handleShowBalance = () => {
        dispatch(setShowBalance(!showBalance))
    }

    // 仅在「按压中 → 松手」时恢复，避免挂载时误写今日收益；数据来自 ref / originalEarnings，无闭包过期问题
    useEffect(() => {
        if (prevIsActiveRef.current && !isActive) {
            setDisplayValue(balanceFromApiRef.current)
            setTodayEarnings(originalEarnings.value.amount)
            setTodayEarningsPercent(originalEarnings.value.percent)
        }
        prevIsActiveRef.current = isActive
    }, [isActive])

    const fetchSnapshot = async () => {
        try {
            const res = await assetSnapshot()

            if (res.data) {
                const { asset_snapshots, daily_change_amount, daily_change_percent, total_asset } =
                    res.data
                console.log('[ res ] >', asset_snapshots)
                if (!Array.isArray(asset_snapshots) || asset_snapshots.length === 0) {
                    return
                }

                const formattedChartData = asset_snapshots.map((item, index) => ({
                    day: index,
                    amount: parseFloat(item.amount),
                }))

                setChartData(formattedChartData)

                const totalStr =
                    total_asset != null && total_asset !== '' ? String(total_asset) : '0.00'
                balanceFromApiRef.current = totalStr

                const dailyChangeAmountNum = Number.parseFloat(daily_change_amount)
                const dailyChangePercentNum = Number.parseFloat(daily_change_percent)
                const amountStr = Number.isFinite(dailyChangeAmountNum)
                    ? dailyChangeAmountNum.toFixed(2)
                    : '0.00'
                const percentStr = Number.isFinite(dailyChangePercentNum)
                    ? `${dailyChangePercentNum}`
                    : '0'
                originalEarnings.value = {
                    amount: amountStr,
                    percent: percentStr,
                }

                // 正在滑动看曲线时只更新 ref，避免与 scrub 抢显示；松手后 isActive 变 false 会 effect 恢复
                setApiTotalAsset(totalStr)
                if (!isChartPressActiveRef.current) {
                    setDisplayValue(totalStr)
                    setTodayEarnings(amountStr)
                    setTodayEarningsPercent(percentStr)
                }
            }
        } catch (err) {
            console.error('获取资产快照失败:', err)
        }
    }

    useEffect(() => {
        if (!isFocused) return
        fetchSnapshot()
    }, [isFocused])

    const displayConfig = useMemo(() => {
        const palette = jsTheme[theme]

        const amountValue = Number(String(todayEarnings).replace(/[$,%\s,]/g, ''))
        const percentValue = Number(String(todayEarningsPercent).replace(/[%\s,]/g, ''))
        const changeAmount = Number.isFinite(amountValue) ? amountValue : 0
        const changePercent = Number.isFinite(percentValue) ? percentValue : 0
        const isNegative = changeAmount < 0
        const isZero = !changeAmount

        const colorClass = isNegative
            ? 'text-[--color-text-down]'
            : isZero
              ? 'text-[--color-text-weak]'
              : 'text-[--color-text-up]'

        const isPercentNegative = changePercent < 0
        const isPercentZero = !changePercent
        const percentColorClass = isPercentNegative
            ? 'text-[--color-text-down]'
            : isPercentZero
              ? 'text-[--color-text-weak]'
              : 'text-[--color-text-up]'

        // /目前分三种情况 右侧图表
        // 1.先看今日盈亏  有数据的话盈利就是绿涨红跌
        // 2.今日盈亏没有数据  第一根线和最后一根线做对比   看整体  整体下跌就是红色  上涨就是绿色
        // 3.今日盈亏没有数据  切是一根直线的话  代表资金没有变化  那么就是灰色
        let chartLineColor
        if (isNegative) {
            chartLineColor = palette.colorTextDown
        } else if (!isZero) {
            chartLineColor = palette.colorTextUp
        } else {
            const firstAmount = chartData[0]?.amount
            const lastAmount = chartData[chartData.length - 1]?.amount
            if (firstAmount != null && lastAmount != null && lastAmount !== firstAmount) {
                chartLineColor =
                    lastAmount > firstAmount ? palette.colorTextUp : palette.colorTextDown
            } else {
                chartLineColor = palette.colorTextWeak
            }
        }

        const sign = isNegative ? '-' : isZero ? '' : '+'
        const formattedEarnings = `${sign}$${formatNumberWithCommasFixed2(Math.abs(changeAmount), '0.00', 2)}`
        const formattedPercent = `${formatNumberWithCommasFixed2(changePercent, '0.00', 2)}%`

        return {
            earnings: formattedEarnings,
            percent: formattedPercent,
            colorClass,
            percentColorClass,
            chartLineColor,
        }
    }, [todayEarnings, todayEarningsPercent, theme, chartData])

    const formatBalance = (value, maxLen = 13) => {
        const s = String(value ?? '')
        if (s.length <= maxLen) return s
        return s.slice(0, maxLen) + '...'
    }

    return (
        <View className="flex-row" style={styles.container}>
            <View className="flex-col" style={[styles.leftColumn, styles.leftWrap]}>
                <View className="flex-row items-center" style={styles.titleRow}>
                    <AlignAndroidText
                        className="text-[--color-text-weak] font-[400]"
                        style={proportStyles.fontSize13}
                    >
                        {t('stonks_stock_account_balance')}
                    </AlignAndroidText>
                    <Pressable onPress={handleShowBalance} hitSlop={10}>
                        {showBalance ? (
                            <Icon
                                size={proportionalScale(16)}
                                className="text-[--color-icon-subtle]"
                                icon="&#xe6b6;"
                            />
                        ) : (
                            <EyeIcon size={proportionalScale(16)} />
                        )}
                    </Pressable>
                </View>
                <View className="flex-row items-center" style={styles.balanceRow}>
                    <AppText
                        fontFamily="semibold"
                        className="text-[--color-text] font-[600]"
                        style={[proportStyles.fontSize30, styles.balanceTextFill]}
                        numberOfLines={1}
                        minimumFontScale={0.4}
                        useFontForAllLanguages
                    >
                        {showBalance ? (
                            <AppText fontFamily="medium" className="text-[--color-text]">
                                ******
                            </AppText>
                        ) : (
                            '$' + formatBalance(formatNumberWithCommasFixed2(displayValue, '0.00'))
                        )}
                    </AppText>
                </View>
                <View style={styles.earningsRow}>
                    <Pressable onPress={onTodayEarningsPress} style={styles.earningsLabelPressable}>
                        <AlignAndroidText
                            className="text-[--color-text]"
                            style={{
                                paddingBottom: Platform.OS === 'ios' ? 2 : 3,
                            }}
                        >
                            {t('stonks_assets_today_earnings')}
                        </AlignAndroidText>
                    </Pressable>
                    <View style={styles.earningsValueWrap}>
                        <AppText
                            className={`${displayConfig.colorClass} font-[500] text-[14px]`}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.85}
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text-subtle]">
                                    ******
                                </AppText>
                            ) : (
                                <>
                                    <AppText
                                        className={`${displayConfig.colorClass} font-[500] text-[14px]`}
                                        useFontForAllLanguages
                                    >
                                        {` ${displayConfig.earnings} `}
                                    </AppText>
                                    <AppText
                                        className={`${displayConfig.percentColorClass} font-[500] text-[14px]`}
                                        useFontForAllLanguages
                                    >
                                        {`(${displayConfig.percent})`}
                                    </AppText>
                                </>
                            )}
                        </AppText>
                    </View>
                </View>
            </View>
            <View style={styles.chartWrap}>
                {!showBalance && Number(apiTotalAsset) > 0 && chartData.length > 0 && (
                    <View style={styles.chartInner}>
                        <CartesianChart
                            data={chartData}
                            xKey="day"
                            yKeys={['amount']}
                            axisOptions={{
                                lineColor: 'transparent',
                                tickCount: 0,
                            }}
                            chartPressState={state}
                            frame={{
                                lineWidth: 0,
                                strokeColor: 'transparent',
                            }}
                            domainPadding={5}
                        >
                            {({ points }) => (
                                <>
                                    <Line
                                        points={points.amount}
                                        color={displayConfig.chartLineColor}
                                        strokeWidth={scale(1.5)}
                                        animate={{ type: 'timing', duration: 300 }}
                                    />
                                    {isActive && (
                                        <Circle
                                            cx={state.x.position}
                                            cy={state.y.amount.position}
                                            r={scale(3)}
                                            color={displayConfig.chartLineColor}
                                            opacity={0.8}
                                        />
                                    )}
                                </>
                            )}
                        </CartesianChart>
                    </View>
                )}
            </View>
        </View>
    )
}

export default memo(AssetBalanceCard)
