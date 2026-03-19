import React from 'react'
import { Svg, Path } from 'react-native-svg'
import { useSelector } from 'react-redux'

const RwaContractIcon = ({ width = 24, height = 24, fill }) => {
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
                d="M21 16H19V4H4V20H9.5V22H2V2H21V16ZM17 13H6V11H17V13ZM17 8H6V6H17V8Z"
                fill={fillColor}
                fillOpacity={0.9}
            />
            <Path
                d="M16.9039 22.0005L18.5689 19.5795L16.9489 17.2305H18.2179L19.2169 18.7875H19.2349L20.2249 17.2305H21.5029L19.8739 19.5795L21.5389 22.0005H20.2699L19.2349 20.3805H19.2169L18.1819 22.0005H16.9039Z"
                fill={fillColor}
                fillOpacity={0.9}
            />
            <Path
                d="M11.8147 19.9844L12.8677 19.7954C13.0027 20.7224 13.4257 21.1364 14.2897 21.1364C14.9737 21.1364 15.3967 20.7854 15.3967 20.2094C15.3967 19.5884 15.0097 19.2824 14.2267 19.2824H13.6597V18.4094H14.1547C14.8027 18.4094 15.2347 18.0944 15.2347 17.6264C15.2347 17.1314 14.8477 16.8074 14.2267 16.8074C13.5427 16.8074 13.0927 17.1584 12.9937 17.7614L11.9407 17.5814C12.0217 17.0504 12.2737 16.6184 12.6787 16.3034C13.0927 15.9794 13.6057 15.8174 14.2267 15.8174C15.4507 15.8174 16.3147 16.5284 16.3147 17.5004C16.3147 18.0404 16.0177 18.4814 15.5227 18.7244V18.7424C16.1077 18.9944 16.4857 19.5704 16.4857 20.2814C16.4857 21.3524 15.5947 22.1354 14.2897 22.1354C12.8767 22.1354 11.9677 21.3434 11.8147 19.9844Z"
                fill={fillColor}
                fillOpacity={0.9}
            />
        </Svg>
    )
}

export default RwaContractIcon

