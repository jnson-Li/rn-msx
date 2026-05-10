import React from 'react'
import { Svg, Path } from 'react-native-svg'
import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'

export type AssetSlidersIconProps = {
    size?: number
    stroke?: string
}

/** 资产列表标题旁「双滑杆」示意图标（与设计稿 22×22 一致，描边随主题） */
export default function AssetSlidersIcon({ size = 22, stroke }: AssetSlidersIconProps) {
    const theme = useSelector((state: { user: { theme: string } }) => state.user.theme)
    const palette = theme === 'dark' ? jsTheme.dark : jsTheme.light
    const strokeColor = stroke ?? palette.colorText

    return (
        <Svg width={size} height={size} viewBox="0 0 22 22" fill="none">
            <Path
                d="M12.8335 15.5833H4.5835"
                stroke={strokeColor}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <Path
                d="M17.4165 6.41669H9.1665"
                stroke={strokeColor}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <Path
                d="M15.5835 18.3333C17.1023 18.3333 18.3335 17.1021 18.3335 15.5833C18.3335 14.0645 17.1023 12.8333 15.5835 12.8333C14.0647 12.8333 12.8335 14.0645 12.8335 15.5833C12.8335 17.1021 14.0647 18.3333 15.5835 18.3333Z"
                stroke={strokeColor}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <Path
                d="M6.4165 9.16669C7.93529 9.16669 9.1665 7.93547 9.1665 6.41669C9.1665 4.8979 7.93529 3.66669 6.4165 3.66669C4.89772 3.66669 3.6665 4.8979 3.6665 6.41669C3.6665 7.93547 4.89772 9.16669 6.4165 9.16669Z"
                stroke={strokeColor}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </Svg>
    )
}
