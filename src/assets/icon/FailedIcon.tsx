import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

type FailedIconProps = {
    size?: number
    fill?: string
}

// Failure/failed (X) icon.
const FailedIcon = ({ size = 30, fill }: FailedIconProps) => {
    const theme = useSelector((state: any) => state.user.theme)
    // 默认使用白色，避免大多数彩色背景上不可见；如需自定义可通过 fill 覆盖。
    const fillColor = (fill ?? theme === 'light') ? '#ffffff' : '#000000'

    return (
        <Svg width={size} height={size} viewBox="0 0 30 30" fill="none">
            <Path
                d="M19.2156 15.1789L26.7866 22.7499L22.749 26.7875L15.178 19.2164L7.6077 26.7868L3.57014 22.7492L11.1405 15.1789L3.57014 7.60857L7.6077 3.57101L15.178 11.1413L22.749 3.57032L26.7866 7.60788L19.2156 15.1789Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default FailedIcon
