import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

type CloseCircleIconProps = {
    size?: number
    fill?: string
    fillOpacity?: number
}

/**
 * 描边圆形关闭按钮，用于弹在卡片下方的关闭入口（资源位弹窗等）。
 * 路径直接取自设计稿导出的 SVG，圆环和叉号是同一条 path。
 */
const CloseCircleIcon = ({ size = 24, fill, fillOpacity = 1 }: CloseCircleIconProps) => {
    const theme = useSelector((state: { user: { theme: string } }) => state.user.theme)

    const fillColor = fill ?? (theme === 'light' ? '#AFAFAF' : '#FFFFFF')

    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
                d="M12 0C18.618 0 24 5.382 24 12C24 18.618 18.618 24 12 24C5.382 24 0 18.618 0 12C0 5.382 5.382 0 12 0ZM12 1.714C9.27198 1.714 6.6557 2.7977 4.7267 4.7267C2.7977 6.6557 1.714 9.27198 1.714 12C1.714 14.728 2.7977 17.3443 4.7267 19.2733C6.6557 21.2023 9.27198 22.286 12 22.286C14.728 22.286 17.3443 21.2023 19.2733 19.2733C21.2023 17.3443 22.286 14.728 22.286 12C22.286 9.27198 21.2023 6.6557 19.2733 4.7267C17.3443 2.7977 14.728 1.714 12 1.714ZM16.108 6.68L17.32 7.892L13.212 12L17.32 16.108L16.108 17.32L12 13.212L7.892 17.32L6.68 16.108L10.788 12L6.68 7.892L7.892 6.68L12 10.788L16.108 6.68Z"
                fill={fillColor}
                fillOpacity={fillOpacity}
            />
        </Svg>
    )
}

export default CloseCircleIcon
