import React from 'react'
import { Svg, Path } from 'react-native-svg'
import { useSelector } from 'react-redux'

const WalletIcon = ({ width = 24, height = 24, fill }) => {
    const fillColor = fill
        ? fill
        : useSelector((state) => (state.user.theme === 'light' ? '#000' : '#fff'))

    return (
        <Svg
            xmlns="http://www.w3.org/2000/svg"
            width={width}
            height={height}
            viewBox="0 0 24 24"
            fill="none"
        >
            <Path
                d="M22.1543 18.4609H0V0H22.1543V18.4609ZM1.84668 16.6152H20.3076V6H1.84668V16.6152ZM8.73438 10.6445L7.31934 12.0586L8.73438 13.4736L7.32031 14.8877L5.90527 13.4727L4.49121 14.8877L3.07715 13.4727L4.49121 12.0586L3.07715 10.6445L4.49219 9.23047L5.90527 10.6436L7.31934 9.23047L8.73438 10.6445ZM1.84668 4.15332H20.3076V1.8457H1.84668V4.15332Z"
                fill={fillColor}
                fillOpacity={0.9}
            />
        </Svg>
    )
}

export default WalletIcon
