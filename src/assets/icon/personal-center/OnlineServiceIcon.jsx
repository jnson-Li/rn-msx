import React from 'react'
import { Svg, Path } from 'react-native-svg'
import { useSelector } from 'react-redux'

const OnlineServiceIcon = ({ width = 24, height = 24, fill }) => {
    const fillColor = fill
        ? fill
        : useSelector((state) => (state.user.theme === 'light' ? '#000' : '#fff'))

    return (
        <Svg
            xmlns="http://www.w3.org/2000/svg"
            width={width}
            height={height}
            viewBox="0 0 24 24"
            fill="none"
        >
            <Path
                d="M12 1.07715C15.5372 1.07715 18.453 3.72973 18.8701 7.1543C21.1738 7.56522 22.9227 9.57815 22.9229 12C22.9226 14.4217 21.1737 16.4336 18.8701 16.8447C18.4533 20.2696 15.5374 22.9229 12 22.9229H11.0771V21.0771H12C14.8038 21.0771 17.077 18.8038 17.0771 16V8C17.0771 5.19609 14.8039 2.92285 12 2.92285C9.1961 2.92285 6.92285 5.19609 6.92285 8V16.9229H5.07715V16.835C2.79978 16.4027 1.07736 14.4031 1.07715 12C1.07729 9.57858 2.82576 7.56571 5.12891 7.1543C5.54598 3.72967 8.46277 1.07715 12 1.07715ZM5.07715 9.06348C3.82889 9.45552 2.92396 10.6224 2.92383 12C2.92403 13.3775 3.82907 14.5433 5.07715 14.9355V9.06348ZM18.9229 14.9355C20.171 14.5434 21.076 13.3776 21.0762 12C21.076 10.6223 20.1712 9.45544 18.9229 9.06348V14.9355Z"
                fill={fillColor}
                fillOpacity={0.9}
            />
        </Svg>
    )
}

export default OnlineServiceIcon

