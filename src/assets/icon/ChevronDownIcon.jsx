import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

const ChevronDownIcon = ({ width = 9, height = 6, fill }) => {
    const theme = useSelector((state) => state.user.theme)
    const fillColor = fill ?? (theme === 'light' ? '#8D8D8D' : 'rgba(255, 255, 255, 0.50)')

    return (
        <Svg
            width={width}
            height={height}
            viewBox="0 0 9 6"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Path
                d="M0.775661 0.000532193L4.43175 3.90116L8.08837 0.0005326L8.86403 0.72739L8.5006 1.11574L4.43175 5.45508L5.63771e-08 0.72739L0.775661 0.000532193Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default ChevronDownIcon
