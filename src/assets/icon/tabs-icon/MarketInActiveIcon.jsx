import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

const MarketInActiveIcon = ({ size = 16, fill }) => {
    const theme = useSelector((state) => state.user.theme)

    const fillColor = fill ?? (theme === 'light' ? '#AFAFAF' : 'rgba(255, 255, 255, 0.50)')

    return (
        <Svg width={size} height={size} viewBox="0 0 18 18" fill="none">
            <Path
                d="M0 8.65895L5.778 3.61047L10.1774 7.43071L18 0.529297V3.61047L10.1785 10.5119L5.778 6.69165L0 11.5548V8.65895ZM0.0603531 14.1786L5.84682 8.93953L10.3871 13.3061L18 6.21306V16.9993C17.9988 17.0624 17.9851 17.1247 17.9598 17.1825C17.9345 17.2404 17.898 17.2927 17.8525 17.3364C17.807 17.3802 17.7533 17.4146 17.6945 17.4376C17.6357 17.4606 17.5729 17.4717 17.5098 17.4705H0.550588C0.487458 17.4717 0.424697 17.4606 0.365891 17.4376C0.307084 17.4146 0.253385 17.3802 0.20786 17.3364C0.162335 17.2927 0.125876 17.2404 0.100566 17.1825C0.0752567 17.1247 0.0615922 17.0624 0.0603531 16.9993V14.1786Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default MarketInActiveIcon
