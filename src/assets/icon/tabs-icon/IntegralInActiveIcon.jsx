import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

const IntegralInActiveIcon = ({ size = 18, fill }) => {
    const theme = useSelector((state) => state.user.theme)

    const fillColor = fill ?? (theme === 'light' ? '#AFAFAF' : 'rgba(255, 255, 255, 0.50)')

    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <Path
                d="M22 8.25V19.25C22 19.8023 21.5523 20.25 21 20.25H3C2.44772 20.25 2 19.8023 2 19.25V8.25H22ZM12 11.7031L14.5459 14.249L12 16.7949L13.4541 18.25L16 15.7041L18.5459 18.249L20.001 16.7949L17.4541 14.249L20 11.7031L18.5459 10.249L16 12.7949L13.4551 10.248L12 11.7031ZM21 3.75C21.5523 3.75 22 4.19772 22 4.75V6.75H2V4.75C2 4.19772 2.44772 3.75 3 3.75H21Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default IntegralInActiveIcon
