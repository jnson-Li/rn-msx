import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

type Props = {
    size?: number
    fill?: string
}

/** 账户密码 + 身份验证器 */
const VerifyMethodPasswordGaIcon = ({ size = 24, fill }: Props) => {
    const theme = useSelector((state: { user: { theme: string } }) => state.user.theme)
    const fillColor = fill ?? (theme === 'light' ? '#000000' : '#FFFFFF')

    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
                d="M12.0039 10.2559L15.582 4.05957L17.3135 5.05957L13.7441 11.2432H20.8867V13.2432H13.7285L17.3076 19.4424L15.5762 20.4424L12.0039 14.2549L8.43066 20.4463L6.69824 19.4463L10.2793 13.2432H3.12012V11.2432H10.2646L6.69238 5.05566L8.4248 4.05566L12.0039 10.2559Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default VerifyMethodPasswordGaIcon
