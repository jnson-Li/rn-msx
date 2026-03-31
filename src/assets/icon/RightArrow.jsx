import React from 'react'
import { G, Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

const RightArrow = ({ size = 24, fill }) => {
    const fillColor = fill
        ? fill
        : useSelector((state) => (state.user.theme === 'light' ? '#000' : '#fff'))
    return (
        <Svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Path
                d="M20.1503 13H6.05029V11.0005H20.1503L17.0498 7.9L18.4508 6.5005L23.9498 11.9995L18.5498 17.5L17.1503 16.1005L20.1503 13Z"
                fill={fillColor}
            />
        </Svg>
    )
}

const RightArrow2 = ({ size = 14, fill }) => {
    const fillColor = fill
        ? fill
        : useSelector((state) => (state.user.theme === 'light' ? '#000' : '#fff'))
    return (
        <Svg
            width={size}
            height={size}
            viewBox="0 0 14 14"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Path
                d="M4.75867 12.4436L3.88867 11.5588L8.372 6.99913L3.88867 2.43949L4.75758 1.55469L10.1109 6.99913L4.75867 12.4436Z"
                fill={fillColor}
            />
        </Svg>
    )
}

const RIGHT_ARROW3_PATH_WIDTH = 7.38477
const RIGHT_ARROW3_PATH_HEIGHT = 12
const RIGHT_ARROW3_TX = (16 - RIGHT_ARROW3_PATH_WIDTH) / 2
const RIGHT_ARROW3_TY = (16 - RIGHT_ARROW3_PATH_HEIGHT) / 2

const RightArrow3 = ({ size = 14, fill }) => {
    const fillColor = fill
        ? fill
        : useSelector((state) => (state.user.theme === 'light' ? '#000' : '#fff'))
    return (
        <Svg
            width={size}
            height={size}
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <G transform={`translate(${RIGHT_ARROW3_TX}, ${RIGHT_ARROW3_TY})`}>
                <Path
                    d="M0.000474453 1.05008L5.28109 5.99965L0.000474453 10.9499L0.984484 12L1.51023 11.508L7.38477 5.99965L0.984484 0L0.000474453 1.05008Z"
                    fill={fillColor}
                />
            </G>
        </Svg>
    )
}

export { RightArrow, RightArrow2, RightArrow3 }
