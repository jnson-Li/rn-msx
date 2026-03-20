import React from 'react'
import { Svg, Path } from 'react-native-svg'
import { useSelector } from 'react-redux'

const TransferRecordIcon = ({ width = 26, height = 26, color }) => {
    const strokeColor = color
        ? color
        : useSelector((state) => (state.user.theme === 'light' ? '#000' : '#fff'))

    return (
        <Svg
            xmlns="http://www.w3.org/2000/svg"
            width={width}
            height={height}
            viewBox="0 0 26 26"
            fill="none"
        >
            <Path
                d="M7.85352 3.80469L3.61088 8.04733L7.85352 12.29"
                stroke={strokeColor}
                strokeWidth={2}
            />
            <Path d="M5.00098 8H22.001" stroke={strokeColor} strokeWidth={2} />
            <Path
                d="M17.7578 22.4858L22.0005 18.2432L17.7578 14.0006"
                stroke={strokeColor}
                strokeWidth={2}
            />
            <Path d="M20.6104 18.2905L3.61035 18.2905" stroke={strokeColor} strokeWidth={2} />
        </Svg>
    )
}

export default TransferRecordIcon
