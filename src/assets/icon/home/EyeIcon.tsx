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
        <Svg
            width={size}
            height={iconHeight}
            viewBox="0 1.75 14 10.5"
            fill="none"
        >
            <Path
                d="M6.99839 1.75C10.1438 1.75 12.7606 4.01319 13.3092 7C12.7606 9.98678 10.1438 12.25 6.99839 12.25C3.85295 12.25 1.23613 9.98678 0.6875 7C1.23613 4.01319 3.85295 1.75 6.99839 1.75ZM6.99839 11.0833C9.46915 11.0833 11.5834 9.36367 12.1185 7C11.5834 4.63635 9.46915 2.91667 6.99839 2.91667C4.52756 2.91667 2.41334 4.63635 1.87817 7C2.41334 9.36367 4.52756 11.0833 6.99839 11.0833ZM6.99839 9.625C5.54862 9.625 4.37336 8.44976 4.37336 7C4.37336 5.55025 5.54862 4.375 6.99839 4.375C8.44809 4.375 9.62339 5.55025 9.62339 7C9.62339 8.44976 8.44809 9.625 6.99839 9.625ZM6.99839 8.45833C7.80379 8.45833 8.45672 7.80541 8.45672 7C8.45672 6.19459 7.80379 5.54167 6.99839 5.54167C6.19298 5.54167 5.54003 6.19459 5.54003 7C5.54003 7.80541 6.19298 8.45833 6.99839 8.45833Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default EyeIcon
