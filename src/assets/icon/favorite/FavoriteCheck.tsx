import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

type FavoriteCheckProps = {
    size?: number
    fill?: string
}

const FavoriteCheck = ({ size = 16, fill }: FavoriteCheckProps) => {
    const theme = useSelector((state: any) => state.user.theme)

    const fillColor = fill ?? (theme === 'light' ? '#000' : 'rgba(255, 255, 255, 0.90)')

    return (
        <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
            <Path
                d="M8.00025 0C3.58166 0 0 3.5815 0 8C0 12.4185 3.58166 16 7.99975 16C12.4178 16 16 12.4185 16 8C16 3.5815 12.4183 0 8.00025 0ZM8.02775 10.674L6.91385 11.873L2.39628 7.6765L3.51017 6.4775L6.89735 9.6235L12.4743 3.6175L13.6052 4.668L8.02775 10.674Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default FavoriteCheck
