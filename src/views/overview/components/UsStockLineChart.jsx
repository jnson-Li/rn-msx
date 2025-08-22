import React, { useState, useRef, use } from 'react'
import { Text, View } from 'react-native'

import ToolTip from './ToolTip'

import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/useToast.jsx'
import { useSelector, useDispatch } from 'react-redux'
import inter from '@/assets/iconfont/Inter_18pt-Light.ttf'
import { log } from '@react-native-firebase/crashlytics'
import { CartesianChart, Line, useChartPressState } from 'victory-native'
import { Circle, useFont } from '@shopify/react-native-skia'

const UsStockLineChart = ({ dayEarnings }) => {
    const { t } = useTranslation()
    const toast = useToast()
    const font = useFont(inter, 12)

    const { state, isActive } = useChartPressState({
        x: { day: '2025-01-01' },
        y: { highTmp: 0 },
    })
    const dispatch = useDispatch()
    const theme = useSelector((state) => state.user.theme)
    const [layout, setLayout] = useState({ x: 0, y: 0, width: 0, height: 0 })

    const DATA = Array.from({ length: 31 }, (_, i) => ({
        day: i.toString(),
        highTmp: 40 + 30 * Math.random(),
    }))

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
                {({ points }) => (
                    <>
                        <Line points={points.highTmp} color="#8a91ff" strokeWidth={3} />
                        {isActive && (
                            <ToolTip
                                x={state.x.position}
                                y={state.y.highTmp.position}
                                value={state}
                                parentLayout={layout}
                            />
                        )}
                    </>
                )}
            </CartesianChart>
        </View>
    )
}

export default UsStockLineChart
