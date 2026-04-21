import React from 'react'
import { Path, Svg, Defs, ClipPath, G, Rect } from 'react-native-svg'
// import { useSelector, useDispatch } from 'react-redux'
const ShareIcon = ({ size = 17 }) => {
    return (
        <Svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
        >
            <G clipPath="url(#clip0_88349_86913)">
                <Path
                    d="M14.6516 9.15761L13.0805 7.58653L11.0492 9.61785V0.890625H8.82751V9.61785L6.79618 7.58653L5.2251 9.15761L9.93835 13.8733L14.6516 9.15761Z"
                    fill="white"
                />
                <Path
                    d="M17.7168 9.71484V16.9365H2.16016V9.71484H-0.0615234V19.1582H19.9385V9.71484H17.7168Z"
                    fill="white"
                />
            </G>
            <Defs>
                <ClipPath id="clip0_88349_86913">
                    <Rect width="20" height="20" fill="white" />
                </ClipPath>
            </Defs>
        </Svg>
    )
}

export default ShareIcon
