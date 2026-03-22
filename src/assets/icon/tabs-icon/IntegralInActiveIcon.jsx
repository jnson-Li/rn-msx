import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

const IntegralInActiveIcon = ({ size = 18, fill }) => {
    const theme = useSelector((state) => state.user.theme)

    const fillColor = fill ?? (theme === 'light' ? '#AFAFAF' : 'rgba(255, 255, 255, 0.50)')
    const width = (size * 20) / 17

    return (
        <Svg width={width} height={size} viewBox="0 0 20 17" fill="none">
            <Path
                d="M20 4.5V15.5C20 16.0523 19.5523 16.5 19 16.5H1C0.447715 16.5 0 16.0523 0 15.5V4.5H20ZM10 7.95312L12.5459 10.499L10 13.0449L11.4541 14.5L14 11.9541L16.5459 14.499L18.001 13.0449L15.4541 10.499L18 7.95312L16.5459 6.49902L14 9.04492L11.4551 6.49805L10 7.95312ZM19 0C19.5523 0 20 0.447715 20 1V3H0V1C0 0.447715 0.447715 2.73808e-08 1 0H19Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default IntegralInActiveIcon
