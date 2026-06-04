import React from 'react'
import { Path, Svg, G, Rect, Mask } from 'react-native-svg'
import { useSelector } from 'react-redux'

type CloseIconProps = {
    size?: number | string
    fill?: string
}

const AvatarLight = ({ size = 60, fill }: CloseIconProps) => {
    const theme = useSelector((state: any) => state.user.theme)

    const fillColor = fill ?? (theme === 'light' ? '#D9D9D9' : 'rgba(255, 255, 255, 0.30)')

    return (
        <Svg width={size} height={size} viewBox="0 0 60 60" fill="none">
            <Rect width="60" height="60" rx="30" fill="#F2F2F2" />
            <Mask
                id="mask0_90625_274325"
                maskUnits="userSpaceOnUse"
                x="0"
                y="0"
                width="60"
                height="60"
            >
                <Rect width="60" height="60" rx="30" fill="#F6F6F6" />
            </Mask>
            <G mask="url(#mask0_90625_274325)">
                <Path
                    d="M4.5 48C4.5 43.8579 7.85787 40.5 12 40.5H19.5L38.25 60H4.5V48Z"
                    fill="#616161"
                />
                <Path
                    d="M55.5 48C55.5 43.8579 52.1421 40.5 48 40.5H41.686L22.5 60H55.5V48Z"
                    fill="#8D8D8D"
                />
            </G>
            <Rect
                x="30.2891"
                y="13.5"
                width="19.5"
                height="19.5"
                rx="4.5"
                transform="rotate(45 30.2891 13.5)"
                fill="#55B813"
            />
        </Svg>
    )
}

export default AvatarLight
