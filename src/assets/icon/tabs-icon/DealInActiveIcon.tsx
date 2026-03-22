import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

type FavoriteCheckProps = {
    size?: number
    fill?: string
}

const DealInActiveIcon = ({ size = 16, fill }: FavoriteCheckProps) => {
    const theme = useSelector((state: any) => state.user.theme)

    const fillColor = fill ?? (theme === 'light' ? '#AFAFAF' : 'rgba(255, 255, 255, 0.50)')
    const width = (size * 19) / 17

    return (
        <Svg width={width} height={size} viewBox="0 0 19 17" fill="none">
            <Path
                d="M5.49747 16.2857L5.49747 13.5446H19L19 9.88968L4.32291e-07 9.88968L5.49747 16.2857ZM11.6701 0L11.6701 2.74116L1.1982e-07 2.74116L2.7958e-07 6.39604L19 6.39604L11.6701 0Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default DealInActiveIcon
