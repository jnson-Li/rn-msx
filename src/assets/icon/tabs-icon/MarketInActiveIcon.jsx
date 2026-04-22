import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

const MarketInActiveIcon = ({ size = 16, fill }) => {
    const theme = useSelector((state) => state.user.theme)

    const fillColor = fill ?? (theme === 'light' ? '#AFAFAF' : 'rgba(255, 255, 255, 0.50)')

    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <Path
                d="M3 11.6589L8.778 6.61047L13.1774 10.4307L21 3.5293V6.61047L13.1785 13.5119L8.778 9.69165L3 14.5548V11.6589ZM3.06035 17.1786L8.84682 11.9395L13.3871 16.3061L21 9.21306V19.9993C20.9988 20.0624 20.9851 20.1247 20.9598 20.1825C20.9345 20.2404 20.898 20.2927 20.8525 20.3364C20.807 20.3802 20.7533 20.4146 20.6945 20.4376C20.6357 20.4606 20.5729 20.4717 20.5098 20.4705H3.55059C3.48746 20.4717 3.4247 20.4606 3.36589 20.4376C3.30708 20.4146 3.25338 20.3802 3.20786 20.3364C3.16233 20.2927 3.12588 20.2404 3.10057 20.1825C3.07526 20.1247 3.06159 20.0624 3.06035 19.9993V17.1786Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default MarketInActiveIcon
