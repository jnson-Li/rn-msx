import React from 'react'
import { Path, Rect, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'

const CopyIcon = ({ size = 16, fill }) => {
    const theme = useSelector((state) => state.user.theme)
    const fillColor = fill ?? jsTheme[theme].colorTextWeak

    return (
        <Svg
            width={size}
            height={size}
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Path
                d="M12.916 12.916H5.47852V10.4375H6.64551V11.749H11.749V6.64551H10.4365V5.47852H12.916V12.916Z"
                fill={fillColor}
            />
            <Rect
                x={3.58333}
                y={3.58333}
                width={6.27083}
                height={6.27083}
                fill="none"
                stroke={fillColor}
                strokeWidth={1.16667}
            />
        </Svg>
    )
}

export const CopyIcon2 = ({ size = 13, fill }) => {
    const theme = useSelector((state) => state.user.theme)
    const fillColor = fill ?? jsTheme[theme].bgColor
    return (
        <Svg
            width={size}
            height={size}
            viewBox="0 0 13 13"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Path
                d="M3.28759 13V9.62729H0V0H9.69412V3.37271H13V13H3.28759ZM4.65911 8.43179V11.5503H11.5726V4.77784H4.65911V8.43075V8.43179ZM1.28618 8.09555H3.27743V3.35404H8.19866V1.3221H1.28517V8.09555H1.28618Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default CopyIcon
