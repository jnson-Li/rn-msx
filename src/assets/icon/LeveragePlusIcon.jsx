import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

const LeveragePlusIcon = ({ size = 24, fill }) => {
    const theme = useSelector((state) => state.user.theme)
    const fillColor = fill || (theme === 'dark' ? '#FFFFFF' : '#000000')

    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M13 11H21V13H13V21H11V13H3V11H11V3H13V11Z" fill={fillColor} />
        </Svg>
    )
}

export default LeveragePlusIcon
