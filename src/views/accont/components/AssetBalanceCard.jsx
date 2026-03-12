import { Text, TouchableOpacity, View, StyleSheet } from 'react-native'
import { memo, useState, useMemo, useCallback, useEffect, useRef } from 'react'
import { Tips } from '@/assets/icon'
import { CartesianChart, Line, useChartPressState } from 'victory-native'
import { Circle } from '@shopify/react-native-skia'
import Animated, { useAnimatedReaction, runOnJS, useSharedValue } from 'react-native-reanimated'
import { assetSnapshot } from '@/api/accont'
import { useIsFocused } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import AlignAndroidText from '@/components/AlignAndroidText'

const styles = StyleSheet.create({
    dotted: {
        height: 1,
        marginTop: 2,
        borderBottomWidth: 1,
        borderBottomColor: '#383838',
        borderStyle: 'dashed',
    },
})

function AssetBalanceCard({ onTipsPress = () => {}, onTodayEarningsPress = () => {} }) {
    const [displayValue, setDisplayValue] = useState('0.00')
    const [todayEarnings, setTodayEarnings] = useState('$0.00')
    const [todayEarningsPercent, setTodayEarningsPercent] = useState('0.00%')
    const [chartData, setChartData] = useState([])
    const isFocused = useIsFocused()
    // 保存原始的收益数据
    const originalEarnings = useSharedValue({ amount: 0, percent: 0 })
    const { state, isActive } = useChartPressState({ x: 0, y: { amount: 0 } })
    const { t } = useTranslation()

    // 监听图表的 Y 值变化，更新显示的余额
    useAnimatedReaction(
        () => state.y.amount.value.value,
        (currentValue) => {
            if (isActive) {
                runOnJS(setTodayEarnings)('--')
                runOnJS(setTodayEarningsPercent)('--')
                runOnJS(setDisplayValue)(currentValue.toFixed(2))
            } else {
                const amount = originalEarnings.value.amount
                const percent = originalEarnings.value.percent
                runOnJS(setTodayEarnings)(amount)
                runOnJS(setTodayEarningsPercent)(percent)
                runOnJS(setDisplayValue)(displayValue)
            }
        },
        [isActive],
    )

    const fetchSnapshot = async () => {
        try {
            const res = await assetSnapshot()

            if (res.data) {
                const { asset_snapshots, daily_change_amount, daily_change_percent, total_asset } =
                    res.data

                // 没有数据直接返回
                if (!Array.isArray(asset_snapshots) || asset_snapshots.length === 0) {
                    return
                }

                // 将快照数据转换为图表数据格式
                const formattedChartData = asset_snapshots.map((item, index) => ({
                    day: index,
                    amount: parseFloat(item.amount),
                }))

                setChartData(formattedChartData)

                setDisplayValue(total_asset)

                setTodayEarnings(parseFloat(daily_change_amount).toFixed(2))
                setTodayEarningsPercent(daily_change_percent)

                // 保存原始数据
                originalEarnings.value = {
                    amount: parseFloat(daily_change_amount).toFixed(2),
                    percent: daily_change_percent,
                }
            }
        } catch (err) {
            console.error('获取资产快照失败:', err)
        }
    }

    useEffect(() => {
        if (!isFocused) return
        const timer = setInterval(() => {
            fetchSnapshot()
        }, 4000)
        fetchSnapshot()
        return () => clearInterval(timer)
    }, [isFocused])

    const displayConfig = useMemo(() => {
        // 处理 '--' 的情况（点击图表时）
        if (todayEarnings === '--') {
            return {
                earnings: '--',
                percent: '--',
                colorClass: 'text-[--color-text]',
            }
        }

        const changeAmount = parseFloat(todayEarnings)
        const isNegative = changeAmount < 0
        const isZero = changeAmount === 0

        // 颜色判断：负数红色、零色、正数绿色
        const colorClass = isNegative
            ? 'text-[--color-text-down]'
            : isZero
              ? 'text-[--color-text]'
              : 'text-[--color-text-up]'

        // 格式化显示：负数不加符号（已有-），零不加符号，正数加+
        const sign = isNegative ? '' : isZero ? '' : '+'
        const formattedEarnings = `${sign}${changeAmount.toFixed(2)}`
        const formattedPercent = `${sign}${todayEarningsPercent}%`

        return {
            earnings: formattedEarnings,
            percent: formattedPercent,
            colorClass,
        }
    }, [todayEarnings, todayEarningsPercent])

    return (
        <View className="flex-row" style={{ marginTop: 24, gap: 4 }}>
            <View className="flex-col justify-between flex-1" style={{ gap: 8 }}>
                {/* 标题 */}
                <View className="flex-row items-center  gap-[4px]">
                    <AlignAndroidText className="text-[--color-text-weak] font-[400] text-[14px]">
                        {t('stonks_stock_account_balance')}
                    </AlignAndroidText>
                    <TouchableOpacity onPress={onTipsPress} hitSlop={10}>
                        <Tips />
                    </TouchableOpacity>
                </View>

                {/* 余额显示 */}
                <View className="flex-row items-center" style={{ height: 32 }}>
                    <Text
                        className="text-[--color-text] font-[700] text-[32px]"
                        style={{ lineHeight: 32 }}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.5}
                    >
                        ${displayValue}
                    </Text>
                </View>

                {/* 今日收益 */}
                <View className="flex-row flex-wrap items-center flex-1" style={{ gap: 4 }}>
                    <TouchableOpacity onPress={onTodayEarningsPress}>
                        <Text className="text-[--color-text] font-[400] text-[14px]">
                            {t('stonks_assets_today_earnings')}
                        </Text>
                        <View style={styles.dotted} />
                    </TouchableOpacity>
                    <View className="">
                        <Text
                            className={`${displayConfig.colorClass} font-[400] text-[14px] `}
                            // numberOfLines={1} // 限制为一行
                            // adjustsFontSizeToFit // 自动调整字体大小
                            // minimumFontScale={0.8} // 最小缩放比例
                        >
                            {displayConfig.earnings} ({displayConfig.percent})
                        </Text>
                    </View>
                </View>
            </View>

            {/* 右侧：图表 */}
            <View className="flex-1">
                {chartData.length > 0 && (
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
                                    color="#EB4B6D"
                                    strokeWidth={2}
                                    animate={{ type: 'timing', duration: 300 }}
                                />
                                {isActive && (
                                    <Circle
                                        cx={state.x.position}
                                        cy={state.y.amount.position}
                                        r={3}
                                        color="#EB4B6D"
                                        opacity={0.8}
                                    />
                                )}
                            </>
                        )}
                    </CartesianChart>
                )}
            </View>
        </View>
    )
}

export default memo(AssetBalanceCard)
