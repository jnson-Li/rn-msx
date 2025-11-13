import React from 'react'
import { Path, Svg, G, Defs, Rect, ClipPath } from 'react-native-svg'
import { useSelector, useDispatch } from 'react-redux'

const AssetActiveIcon = ({ borderColor, fillColor, size = 18 }) => {
    const theme = useSelector((state) => state.user.theme)

    return (
        <Svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <G clip-path="url(#clip0_16372_6780)">
                <Path
                    d="M21.481 11.3831L14.2126 12.3992L20.4834 16.2179C21.1505 14.8915 21.4986 13.4277 21.5 11.9429C21.5 11.772 21.4905 11.5916 21.481 11.3826V11.3831ZM21.3671 9.92953C20.4454 5.76794 16.8261 2.70874 12.5701 2.5L12.8359 11.1261L21.3671 9.92953ZM11.259 9.39701L11.0502 2.52853C6.22393 3.01304 2.5 7.09808 2.5 11.9905C2.5 17.2345 6.76549 21.4998 12 21.4998C13.5093 21.5012 14.997 21.1416 16.3389 20.4509C17.6808 19.7602 18.838 18.7584 19.7139 17.5293L11.3731 12.4465L11.259 9.39701Z"
                    fill={theme == 'dark' ? '#fff' : '#000'}
                />
            </G>
            <Defs>
                <ClipPath id="clip0_16372_6780">
                    <Rect
                        width="19"
                        height="19"
                        fill={theme == 'dark' ? '#fff' : '#000'}
                        transform="translate(2.5 2.5)"
                    />
                </ClipPath>
            </Defs>
        </Svg>
    )
}

export default AssetActiveIcon
