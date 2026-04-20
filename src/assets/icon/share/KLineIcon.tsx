import React from 'react'
import { Circle, Svg, Path } from 'react-native-svg'
import { useSelector } from 'react-redux'

type CloseIconProps = {
    size?: number
    fill?: string
}

const KLineIcon = ({ size = 20, fill }: CloseIconProps) => {
    const fillColor = fill
        ? fill
        : useSelector((state) => (state.user.theme === 'light' ? '#000' : '#fff'))

    return (
        <Svg width={size} height={size} viewBox="0 0 22 22" fill="none">
            <Path
                d="M7.2002 8.32422H9.40039V17.0801H7.2002V20H5.2002V17.0801H3V8.32422H5.2002V2H7.2002V8.32422ZM16.7998 20H14.7998V13.1895H16.7998V20ZM5 15.2559H7.40039V10.1484H5V15.2559ZM16.7998 4.43262H19V13.1885H12.5996V4.43262H14.7998V2H16.7998V4.43262ZM14.5996 11.3643H17V6.25684H14.5996V11.3643Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default KLineIcon
