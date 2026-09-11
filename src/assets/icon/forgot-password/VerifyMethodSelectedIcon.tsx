import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

type Props = {
    size?: number
    fill?: string
}

/** 验证方式选中态 */
const VerifyMethodSelectedIcon = ({ size = 16, fill }: Props) => {
    const theme = useSelector((state: { user: { theme: string } }) => state.user.theme)
    const fillColor = fill ?? (theme === 'light' ? '#000000' : '#FFFFFF')

    return (
        <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
            <Path
                d="M8 1C11.866 1 15 4.13401 15 8C15 11.866 11.866 15 8 15C4.13401 15 1 11.866 1 8C1 4.13401 4.13401 1 8 1ZM7.30859 8.91504L5.53027 7.13672L4.46973 8.19727L7.35645 11.084L7.88574 10.5068L11.5527 6.50684L10.4473 5.49316L7.30859 8.91504Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default VerifyMethodSelectedIcon
