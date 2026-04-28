import React from 'react'
import { Path, Svg, type SvgProps } from 'react-native-svg'
import { useSelector } from 'react-redux'
import type { RootState } from '@/store'

const STAR_PATH =
    'M14.4263 6.82009L21.0827 8.26715L16.5453 13.3635L17.2312 20.1641L10.9993 17.4076L4.76747 20.1641L5.45339 13.3635L0.916016 8.26715L7.57238 6.82009L10.9993 0.914062L14.4263 6.82009Z'

export interface FavoriteIconProps extends Omit<SvgProps, 'fill' | 'width' | 'height'> {
    isCheck?: boolean
    size?: number
    fill?: string
    fillColor?: string
    borderColor?: string
}

const FavoriteIcon = ({
    isCheck = false,
    size = 18,
    fill = undefined,
    fillColor = undefined,
    borderColor = undefined,
    ...props
}: FavoriteIconProps) => {
    const theme = useSelector((state: RootState) => state.user.theme)

    const checked =
        typeof isCheck === 'boolean'
            ? isCheck
            : fillColor === '#FEAE2B' || fill === '#FEAE2B' || borderColor === '#FEAE2B'

    const resolvedFill = checked
        ? (fillColor ?? fill ?? '#FEAE2B')
        : (fillColor ?? fill ?? (theme === 'dark' ? '#000000' : '#FFFFFF'))

    const resolvedStroke = checked
        ? (borderColor ?? resolvedFill)
        : (borderColor ?? (theme === 'dark' ? '#fff' : '#000'))

    return (
        <Svg width={size} height={size} viewBox="0 0 22 22" fill="none" {...props}>
            <Path
                d={STAR_PATH}
                fill={resolvedFill}
                stroke={resolvedStroke}
                strokeWidth={2}
                strokeLinejoin="round"
            />
        </Svg>
    )
}

export default FavoriteIcon
