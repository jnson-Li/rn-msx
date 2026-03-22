import React from 'react'
import { Circle, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

type FavoriteUnCheckProps = {
    size?: number
    fill?: string
}

const FavoriteUnCheck = ({ size = 16, fill }: FavoriteUnCheckProps) => {
    const theme = useSelector((state: any) => state.user.theme)

    const strokeColor = fill ?? (theme === 'light' ? '#8D8D8D' : 'rgba(255, 255, 255, 0.50)')

    return (
        <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
            <Circle cx={8} cy={8} r={7.5} stroke={strokeColor} />
        </Svg>
    )
}

export default FavoriteUnCheck
