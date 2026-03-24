import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

type FavoriteCheckProps = {
    size?: number
    fill?: string
}

const DealActiveIcon = ({ size = 16, fill }: FavoriteCheckProps) => {
    const theme = useSelector((state: any) => state.user.theme)

    const fillColor = fill ?? (theme === 'light' ? '#FFFFFF' : '#000000')
    const width = (size * 19) / 17

    return (
        <Svg width={width} height={size} viewBox="0 0 17 19" fill="none">
            <Path
                d="M16.2857 13.5025L13.5446 13.5025V-1.83723e-09L9.88968 1.57924e-07L9.88968 19L16.2857 13.5025ZM0 7.32995L2.74116 7.32995L2.74116 19L6.39604 19L6.39604 -2.7958e-07L0 7.32995Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default DealActiveIcon
