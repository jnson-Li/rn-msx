import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

const LeverageMinusIcon = ({ width = 18, height = 2, fill }) => {
    const theme = useSelector((state) => state.user.theme)
    const fillColor = fill || (theme === 'dark' ? '#FFFFFF' : '#000000')

    return (
        <Svg width={width} height={height} viewBox="0 0 18 2" fill="none">
            <Path d="M18 2H0V0H18V2Z" fill={fillColor} />
        </Svg>
    )
}

export default LeverageMinusIcon
