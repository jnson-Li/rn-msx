import React, { useState, useRef, useMemo } from 'react'

import { View } from 'react-native'
import { Bar, CartesianChart, useChartPressState } from 'victory-native'
import { LinearGradient, useFont, vec } from '@shopify/react-native-skia'
import inter from '@/assets/iconfont/Inter_18pt-Light.ttf'
import ToolTip from './ToolTip'

const UsStockBarChart = ({ dayEarnings }) => {
    const font = useFont(inter, 12)

    const [layout, setLayout] = useState({ x: 0, y: 0, width: 0, height: 0 })

    const { state, isActive } = useChartPressState({ x: 0, y: { highTmp: 0 } })
    const yExtent = useMemo(() => {
        // 过滤掉非法值
        const vals = dayEarnings
            .map((d) => d?.highTmp)
            .filter((v) => typeof v === 'number' && !Number.isNaN(v))

        if (vals.length === 0) return [-10, 10] // 兜底，防止空数组

        const min = Math.min(...vals)
        const max = Math.max(...vals)
        const padding = Math.max((max - min) * 0.1, 1) // 至少 1，防止全同值时 padding 为 0
        return [min - padding, max + padding]
    }, [dayEarnings])
    return (
        <View
            className="flex-1"
            onLayout={({
                nativeEvent: {
                    layout: { x, y, width, height },
                },
            }) => setLayout({ x, y, width, height })}
        >
            <CartesianChart
                data={dayEarnings}
                xKey="day"
                yKeys={['highTmp']}
                domain={{ y: yExtent }}
                axisOptions={{
                    font,
                    lineWidth: {
                        grid: {
                            x: 0,
                            y: 1,
                        },
                    },
                    labelColor: {
                        x: '#8d8d8d',
                        y: '#8d8d8d',
                    },
                    formatXLabel: (value) => '',
                }}
                chartPressState={state}
            >
                {({ points, chartBounds }) => {
                    return points.highTmp.map((point, index) => {
                        return (
                            <>
                                <Bar
                                    key={index}
                                    barCount={points.highTmp.length}
                                    points={[point]} // 👈 Pass in the individual point as a single element array
                                    chartBounds={chartBounds}
                                    animate={{ type: 'spring' }}
                                    roundedCorners={{
                                        topLeft: 5,
                                        topRight: 5,
                                    }}
                                    color={dayEarnings[index].highTmp >= 0 ? '#34c38f' : '#f46a6a'}
                                ></Bar>
                                {isActive && (
                                    <ToolTip
                                        x={state.x.position}
                                        y={state.y.highTmp.position}
                                        value={state}
                                        parentLayout={layout}
                                    />
                                )}
                            </>
                        )
                    })
                }}
            </CartesianChart>
        </View>
    )
}
export default UsStockBarChart
