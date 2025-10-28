import React from 'react'
import { Path, Svg, G, Defs, Rect, ClipPath } from 'react-native-svg'

const WarningLogin = () => {
    return (
        <Svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <G clip-path="url(#clip0_16356_27566)">
                <Path
                    d="M7.73333 0.240234C3.46667 0.240234 0 3.76023 0 8.0269C0 12.2936 3.46667 15.7602 7.73333 15.7602C12 15.7602 15.4667 12.2936 15.4667 8.0269C15.52 3.76023 12 0.240234 7.73333 0.240234ZM7.73333 14.3202C4.26667 14.3202 1.44 11.4936 1.44 8.0269C1.44 4.56023 4.26667 1.73357 7.73333 1.73357C11.2 1.73357 14.0267 4.56023 14.0267 8.0269C14.0267 11.4936 11.2 14.3202 7.73333 14.3202Z"
                    fill="#55B813"
                />
                <Path
                    d="M7.19995 3.57422H8.79995V8.90755H7.19995V3.57422ZM7.19995 10.5076H8.79995V12.1076H7.19995V10.5076Z"
                    fill="#55B813"
                />
            </G>
            <Defs>
                <ClipPath id="clip0_16356_27566">
                    <Rect width="16" height="16" fill="white" />
                </ClipPath>
            </Defs>
        </Svg>
    )
}

export default WarningLogin
