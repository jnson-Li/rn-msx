import * as React from 'react'
import { useState, useEffect } from 'react'
import { View, StyleSheet, Button } from 'react-native'
import { CartesianChart, Area, Line } from 'victory-native'
import { LinearGradient, vec } from '@shopify/react-native-skia'

// const randomNumber = (min = 25, max = 50) => Math.floor(Math.random() * (max - min + 1)) + min

// const DATA = (numberPoints = 8, starting = 1) =>
//     Array.from({ length: numberPoints }, (_, index) => {
//         const middle = randomNumber(10, 40)
//         return {
//             day: index + starting,
//             middle,
//         }
//     })

export default function AreaRangeChartPage({ data, changePerc }) {
    const [chartData, setChartData] = useState([])
    console.log('[ changePerc ] >', changePerc)

    const getData = () => {
        const newData = data?.map((item, index) => {
            return { middle: Number(item), day: index }
        })
        if (newData.length > 0) {
            setChartData(newData)
        }
    }

    useEffect(() => {
        if (!data) return
        getData()
    }, [data])

    return (
        <CartesianChart
            data={chartData}
            xKey="day"
            yKeys={['middle']}
            axisOptions={{
                lineColor: 'transparent',
                tickCount: 0,
            }}
            frame={{
                lineWidth: 0,
                strokeColor: 'transparent',
            }}
        >
            {({ points, chartBounds }) => {
                // ✅ 防御性检查：确保 points 与 chartBo·unds 可用
                if (!points || !chartBounds || !points.middle) {
                    return null
                }

                // chartBounds.bottom 是一个数字，用作 y0
                const bottom = chartBounds.bottom ?? 250

                return (
                    <>
                        <Area
                            points={points.middle}
                            y0={bottom}
                            curveType="natural"
                            animate={{ type: 'timing', duration: 600 }}
                        >
                            {/* LinearGradient 的 end 必须用数字，不可为 undefined */}
                            <LinearGradient
                                start={vec(0, 0)}
                                end={vec(0, bottom)}
                                colors={
                                    changePerc < 0
                                        ? ['rgba(255,0,0,0.4)', 'rgba(255,0,0,0)']
                                        : ['rgba(46,175,112,1)', 'rgba(46,175,112,0)']
                                }
                            />
                        </Area>

                        <Line
                            points={points.middle}
                            color={changePerc < 0 ? '#FF0000' : '#2EAF70'}
                            strokeWidth={1}
                            curveType="natural"
                            animate={{ type: 'timing', duration: 600 }}
                        />
                    </>
                )
            }}
        </CartesianChart>
    )
}
