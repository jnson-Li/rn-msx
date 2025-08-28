import { View } from 'react-native'
import { Pie, PolarChart, type PieSliceData, useSlicePath } from 'victory-native'
import { LinearGradient, Path, Skia, useFont, vec } from '@shopify/react-native-skia'
import { GestureDetector, Gesture } from 'react-native-gesture-handler'
import React, { useState } from 'react'
const datala = [
    { color: '#72489e', label: 'Label 1', value: 139 },
    { color: '#15f8db', label: 'Label 2', value: 129 },
    { color: '#8fc331', label: 'Label 3', value: 134 },
    { color: '#14b52f', label: 'Label 4', value: 1205 },
    { color: '#e59519', label: 'Label 5', value: 30 },
]
function MyChart() {
    const DATA = (numberPoints = 5) =>
        Array.from({ length: numberPoints }, (_, index) => ({
            value: randomNumber(),
            color: generateRandomColor(),
            label: `Label ${index + 1}`,
        }))

    const [activeIndex, setActiveIndex] = useState<number | null>(null)
    // 把原始数据转成「带 index」的新数组，但只在组件内部用，不影响外部
    const dataWithIndex = datala.map((d, i) => ({ ...d, index: i }))
    /* 手势：手指按下某个 slice 时触发 */
    const createGesture = (index: number) =>
        Gesture.Tap()
            .onStart(() => setActiveIndex(index))
            .onEnd(() => setActiveIndex(null)) // 手指抬起后复原
            .runOnJS(true)

    // console.log('[ DATA ] >', DATA())
    return (
        <View style={{ height: 200 }}>
            <PolarChart
                data={dataWithIndex} // 👈 specify your data
                labelKey={'label'} // 👈 specify data key for labels
                valueKey={'value'} // 👈 specify data key for values
                colorKey={'color'} // 👈 specify data key for color
            >
                <Pie.Chart innerRadius={80}>
                    {({ slice }) => <MyCustomSlice slice={slice} />}
                </Pie.Chart>
            </PolarChart>
        </View>
    )
}

function MyCustomSlice({ slice }: { slice: PieSliceData }) {
    // 👇 use the hook to generate a path object.
    const path = useSlicePath({ slice })
    console.log('[ slice ] >', slice)
    /* 👇 experiment with any other customizations you want */
    return <Path path={path} color={slice.color} style="fill" />
}

function randomNumber() {
    return Math.floor(Math.random() * 26) + 125
}
function generateRandomColor(): string {
    // Generating a random number between 0 and 0xFFFFFF
    const randomColor = Math.floor(Math.random() * 0xffffff)
    // Converting the number to a hexadecimal string and padding with zeros
    return `#${randomColor.toString(16).padStart(6, '0')}`
}

function calculateGradientPoints(
    radius: number,
    startAngle: number,
    endAngle: number,
    centerX: number,
    centerY: number,
) {
    // Calculate the midpoint angle of the slice for a central gradient effect
    const midAngle = (startAngle + endAngle) / 2

    // Convert angles from degrees to radians
    const startRad = (Math.PI / 180) * startAngle
    const midRad = (Math.PI / 180) * midAngle

    // Calculate start point (inner edge near the pie's center)
    const startX = centerX + radius * 0.5 * Math.cos(startRad)
    const startY = centerY + radius * 0.5 * Math.sin(startRad)

    // Calculate end point (outer edge of the slice)
    const endX = centerX + radius * Math.cos(midRad)
    const endY = centerY + radius * Math.sin(midRad)

    return { startX, startY, endX, endY }
}

export default MyChart
