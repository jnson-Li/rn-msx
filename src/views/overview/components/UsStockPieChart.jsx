import React, { useState, useRef, useMemo, useEffect } from 'react'

import { View, Text, StyleSheet } from 'react-native'
import { Pie, PolarChart, useChartPressState } from 'victory-native'
import { LinearGradient, useFont, Text as SkiaText } from '@shopify/react-native-skia'
import inter from '@/assets/iconfont/Inter_18pt-Light.ttf'
import ToolTip from './ToolTip'

function generateBeautifulColor() {
    const hue = Math.floor(Math.random() * 360) // 0-359 度
    const saturation = 70 + Math.floor(Math.random() * 30) // 70-100% 饱和度
    const lightness = 40 + Math.floor(Math.random() * 30) // 40-70% 亮度

    return `hsl(${hue}, ${saturation}%, ${lightness}%)`
}
const UsStockPieChart = ({ valuationTotal, assetProportion }) => {
    const font = useFont(inter, 12)
    const [layout, setLayout] = useState({ x: 0, y: 0, width: 0, height: 0 })
    const [data, setData] = useState([{ color: '#e59519', label: 'USD', value: 30 }])

    useEffect(() => {
        // 安全检查
        if (!assetProportion || !Array.isArray(assetProportion)) {
            return
        }

        const randomColor = assetProportion.map((item) => ({
            color: generateBeautifulColor(),
            label: item.symbol || 'Unknown',
            value: item.Rate || 0,
        }))

        setData(randomColor)
    }, [valuationTotal, assetProportion]) // 确保添加所有依赖

    return (
        <>
            <View
                style={{ height: 200 }}
                onLayout={({
                    nativeEvent: {
                        layout: { x, y, width, height },
                    },
                }) => setLayout({ x, y, width, height })}
            >
                <PolarChart data={data} labelKey={'label'} valueKey={'value'} colorKey={'color'}>
                    <Pie.Chart innerRadius={80} />
                </PolarChart>
                <View className="absolute top-[50%] flex-col justify-center items-center gap-2 left-[50%] translate-x-[-50%] translate-y-[-50%]">
                    <Text className="text-[--color-text] font-medium  text-[16px]">总价值</Text>
                    <Text className="text-[--color-text] font-medium  text-[16px]">
                        {'≈$' + valuationTotal}
                    </Text>
                </View>
            </View>
            <View className="flex-col items-center justify-center w-full mt-8">
                {data.map((item, index) => {
                    return (
                        <View
                            key={index}
                            className="flex-row items-center justify-center w-full gap-10 mt-2"
                        >
                            <View className="flex-row items-center min-w-[100px]  justify-start gap-[4px]">
                                <View
                                    style={{
                                        width: 6,
                                        height: 6,
                                        borderRadius: 6,
                                        backgroundColor: item.color,
                                    }}
                                ></View>
                                <Text className="text-[--color-text]">
                                    {item.label == 'USD' || item.label == 'USTD'
                                        ? item.label
                                        : item.label + '.M'}
                                </Text>
                            </View>
                            <Text className="text-[--color-text] min-w-[100px]">{item.value}%</Text>
                        </View>
                    )
                })}
            </View>
        </>
    )
}

export default UsStockPieChart
