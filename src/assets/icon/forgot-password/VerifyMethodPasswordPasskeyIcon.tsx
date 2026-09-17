import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

type Props = {
    size?: number
    fill?: string
}

/** 账户密码 + 通行密钥 */
const VerifyMethodPasswordPasskeyIcon = ({ size = 24, fill }: Props) => {
    const theme = useSelector((state: { user: { theme: string } }) => state.user.theme)
    const fillColor = fill ?? (theme === 'light' ? '#000000' : '#FFFFFF')

    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
                d="M13.1768 3.71094C16.6453 3.71094 19.4578 6.52366 19.458 9.99219C19.4577 13.4606 16.6453 16.2734 13.1768 16.2734C11.9943 16.2734 10.8887 15.9452 9.94434 15.377L5.3125 20.418L4.63574 21.1543L3.16309 19.8008L3.83984 19.0645L4.55273 18.2881L3.16211 16.8975L4.57617 15.4834L5.90625 16.8135L6.49707 16.1709L5.19336 14.8672L6.60742 13.4531L7.85156 14.6973L8.41504 14.084C7.46962 12.9846 6.8966 11.5557 6.89648 9.99219C6.89667 6.52377 9.70834 3.71112 13.1768 3.71094ZM13.1768 5.71191C10.8129 5.7121 8.89667 7.62834 8.89648 9.99219C8.89675 12.356 10.813 14.2733 13.1768 14.2734C15.5407 14.2734 17.4577 12.3561 17.458 9.99219C17.4578 7.62823 15.5408 5.71191 13.1768 5.71191Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default VerifyMethodPasswordPasskeyIcon
