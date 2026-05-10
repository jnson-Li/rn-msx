import React from 'react'
import { View } from 'react-native'
import { Svg, Path } from 'react-native-svg'

type CloseIconProps = {
    size?: number
}

/** viewBox 宽度；与用户坐标系里「左移 2」对应的像素位移为 (2 / VIEWBOX) * size */
const VIEWBOX = 23
const SHIFT_U = 1

const TgIcon = ({ size = 16 }: CloseIconProps) => {
    const shiftPx = (SHIFT_U / VIEWBOX) * size

    return (
        <View style={{ width: size, height: size, overflow: 'visible' }}>
            <Svg
                width={size}
                height={size}
                viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
                fill="none"
                style={{ transform: [{ translateX: -shiftPx }] }}
            >
                <Path
                    d="M8.2764 18.8561L8.61818 13.8567L17.9926 5.67797C18.4076 5.31158 17.9071 5.1343 17.3578 5.45341L5.78633 12.533L0.781774 10.9965C-0.292374 10.701 -0.304581 9.98006 1.0259 9.46003L20.5193 2.17957C21.4103 1.78954 22.2647 2.39231 21.923 3.71603L18.6029 18.8561C18.371 19.9316 17.6996 20.1916 16.7719 19.6952L11.7186 16.0786L9.28952 18.3597C9.00878 18.6315 8.77686 18.8561 8.2764 18.8561Z"
                    fill="white"
                />
            </Svg>
        </View>
    )
}

export default TgIcon
