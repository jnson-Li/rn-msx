import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

type LoginBackProps = {
    size?: number
    height?: number
    fill?: string
}

const ICON_VIEWBOX_WIDTH = 14
const ICON_VIEWBOX_HEIGHT = 10.5

const EyeIcon = ({ size = 26, height, fill }: LoginBackProps) => {
    const theme = useSelector((state: any) => state.user.theme)

    const fillColor = fill ?? (theme === 'light' ? '#afafaf' : 'rgba(255, 255, 255, 0.4)')
    const iconHeight = height ?? (size * ICON_VIEWBOX_HEIGHT) / ICON_VIEWBOX_WIDTH

    return (
        <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
            <Path
                d="M8.00924 2.80078C11.1542 2.80078 13.7707 5.06366 14.3192 8.05006C13.7707 11.0364 11.1542 13.2993 8.00924 13.2993C4.86423 13.2993 2.24777 11.0364 1.69922 8.05006C2.24777 5.06366 4.86423 2.80078 8.00924 2.80078ZM8.00924 12.1328C10.4797 12.1328 12.5936 10.4134 13.1287 8.05006C12.5936 5.68674 10.4797 3.96729 8.00924 3.96729C5.53875 3.96729 3.42482 5.68674 2.88972 8.05006C3.42482 10.4134 5.53875 12.1328 8.00924 12.1328ZM8.00924 10.6747C6.55967 10.6747 5.38457 9.49962 5.38457 8.05006C5.38457 6.60051 6.55967 5.42542 8.00924 5.42542C9.45874 5.42542 10.6339 6.60051 10.6339 8.05006C10.6339 9.49962 9.45874 10.6747 8.00924 10.6747ZM8.00924 9.50819C8.81454 9.50819 9.46737 8.85536 9.46737 8.05006C9.46737 7.24476 8.81454 6.59193 8.00924 6.59193C7.20394 6.59193 6.55108 7.24476 6.55108 8.05006C6.55108 8.85536 7.20394 9.50819 8.00924 9.50819Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default EyeIcon
