import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

type LoginBackProps = {
    size?: number
    fill?: string
}

const LoginBack = ({ size = 26, fill }: LoginBackProps) => {
    const theme = useSelector((state: any) => state.user.theme)

    const fillColor = fill ?? (theme === 'light' ? '#000000' : '#ffffff')

    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
                d="M3.84971 13H17.9497V11.0005H3.84971L6.95021 7.9L5.54921 6.5005L0.0502071 11.9995L5.45021 17.5L6.84971 16.1005L3.84971 13Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default LoginBack
