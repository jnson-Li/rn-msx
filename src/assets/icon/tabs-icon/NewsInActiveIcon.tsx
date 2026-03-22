import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

type FavoriteCheckProps = {
    size?: number
    fill?: string
}

const NewsInActiveIcon = ({ size = 16, fill }: FavoriteCheckProps) => {
    const theme = useSelector((state: any) => state.user.theme)

    const fillColor = fill ?? (theme === 'light' ? '#AFAFAF' : 'rgba(255, 255, 255, 0.50)')
    const width = size

    return (
        <Svg width={width} height={size} viewBox="0 0 1024 1024" fill="none">
            <Path
                d="M928 0H224a96 96 0 0 0-96 96v64H96a96 96 0 0 0-96 96v640a128 128 0 0 0 128 128h768a128 128 0 0 0 128-128V96a96 96 0 0 0-96-96z m32 896c0 35.264-28.736 64-64 64H128c-35.296 0-64-28.736-64-64V256a32 32 0 0 1 32-32h32v640a32 32 0 1 0 64 0V96a32 32 0 0 1 32-32h704c17.632 0 32 14.336 32 32v800z"
                fill={fillColor}
            />
            <Path
                d="M623.936 416.16h256a16 16 0 1 0 0-32h-256a16 16 0 0 0 0 32zM623.936 320.16h256a16 16 0 1 0 0-32h-256a16 16 0 0 0 0 32zM623.936 224.16h256a16 16 0 1 0 0-32h-256a16 16 0 0 0 0 32zM528 864.128h-256a16 16 0 0 0 0 32h256a16 16 0 0 0 0-32zM528 768.128h-256a16 16 0 0 0 0 32h256a16 16 0 0 0 0-32zM528 672.128h-256a16 16 0 0 0 0 32h256a16 16 0 0 0 0-32zM880 864.128h-256a16 16 0 0 0 0 32h256a16 16 0 0 0 0-32zM880 768.128h-256a16 16 0 0 0 0 32h256a16 16 0 0 0 0-32zM880 672.128h-256a16 16 0 0 0 0 32h256a16 16 0 0 0 0-32zM880 480.128h-608a16 16 0 0 0 0 32h608a16 16 0 0 0 0-32zM880 576.128h-608a16 16 0 0 0 0 32h608a16 16 0 0 0 0-32zM288 416h224a32 32 0 0 0 32-32V160.128a32 32 0 0 0-32-32H288a32 32 0 0 0-32 32V384a32 32 0 0 0 32 32z m32-224h160v160h-160V192z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default NewsInActiveIcon
