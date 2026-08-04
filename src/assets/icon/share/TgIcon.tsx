import React from 'react'
import { Circle, Svg, Path } from 'react-native-svg'
import { useSelector } from 'react-redux'

type CloseIconProps = {
    size?: number
    fill?: string
}

const TgIcon = ({ size = 16, fill }: CloseIconProps) => {
    return (
        <Svg width={size} height={size} viewBox="0 0 22 22" fill="none">
            <Path
                d="M8.2764 18.8561L8.61818 13.8567L17.9926 5.67797C18.4076 5.31158 17.9071 5.1343 17.3578 5.45341L5.78633 12.533L0.781774 10.9965C-0.292374 10.701 -0.304581 9.98006 1.0259 9.46003L20.5193 2.17957C21.4103 1.78954 22.2647 2.39231 21.923 3.71603L18.6029 18.8561C18.371 19.9316 17.6996 20.1916 16.7719 19.6952L11.7186 16.0786L9.28952 18.3597C9.00878 18.6315 8.77686 18.8561 8.2764 18.8561Z"
                fill="white"
            />
        </Svg>
    )
}

export default TgIcon
