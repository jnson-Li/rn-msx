import React from 'react'
import { Svg, G, Path, Defs, ClipPath, Rect } from 'react-native-svg'

type DeleteIconProps = {
    stroke?: string
}

const DeleteIcon = ({ stroke = 'white' }: DeleteIconProps) => {
    return (
        <Svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <G clipPath="url(#clip0_13692_107627)">
                <Path
                    d="M2.57129 3.42773H15.4284"
                    stroke={stroke}
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                <Path
                    d="M6.42871 0.856293H11.5716"
                    stroke={stroke}
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                <Path
                    d="M2.57129 6.42856H15.4284V15.5275C15.4284 16.1829 14.7089 16.7143 13.8213 16.7143H4.17843C3.29081 16.7143 2.57129 16.1829 2.57129 15.5275V6.42856Z"
                    stroke={stroke}
                    strokeWidth={1.8}
                    strokeLinejoin="round"
                />
                <Path
                    d="M7.28613 9.42941L10.7147 12.858"
                    stroke={stroke}
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                <Path
                    d="M10.7147 9.42941L7.28613 12.858"
                    stroke={stroke}
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </G>
            <Defs>
                <ClipPath id="clip0_13692_107627">
                    <Rect width="15.4286" height="18" fill="white" transform="translate(1.28613)" />
                </ClipPath>
            </Defs>
        </Svg>
    )
}

export default DeleteIcon
