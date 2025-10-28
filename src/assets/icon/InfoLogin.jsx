import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

const InfoLogin = () => {
    const theme = useSelector((state) => state.user.theme)

    return (
        <Svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
        >
            <Path
                d="M8 0C3.6 0 0 3.6 0 8C0 12.4 3.6 16 8 16C12.4 16 16 12.4 16 8C16 3.6 12.4 0 8 0ZM7 4H9V6H7V4ZM10 12H6V11H7V8H6V7H9V11H10V12Z"
                fill={theme == 'dark' ? 'rgba(255, 255, 255, 0.30)' : '#D9D9D9'}
            />
        </Svg>
    )
}

export default InfoLogin
