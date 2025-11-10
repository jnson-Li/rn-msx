import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector, useDispatch } from 'react-redux'

const LoginBack = () => {
    const theme = useSelector((state) => state.user.theme)

    return (
        <Svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Path
                d="M3.84971 13H17.9497V11.0005H3.84971L6.95021 7.9L5.54921 6.5005L0.0502071 11.9995L5.45021 17.5L6.84971 16.1005L3.84971 13Z"
                fill={theme === 'light' ? '#000000' : '#ffffff'}
            />
        </Svg>
    )
}

export default LoginBack
