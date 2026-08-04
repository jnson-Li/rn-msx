import React from 'react'
import Svg, { Path } from 'react-native-svg'
import { useSelector } from 'react-redux'

type StarIconProps = {
    size?: number
}

export const SecurityStarIcon = ({ size = 48 }: StarIconProps) => {
    const height = (size / 48) * 26
    const theme = useSelector((state: { user: { theme: string } }) => state.user.theme)
    // 星星颜色随主题：深色模式白色，浅色模式黑色；气泡底色两种模式一致
    const starFill = theme === 'dark' ? 'white' : 'black'

    return (
        <Svg width={size} height={height} viewBox="0 0 48 26" fill="none">
            <Path
                d="M0 11C0 4.92487 4.92487 0 11 0H37C43.0751 0 48 4.92487 48 11C48 17.0751 43.0751 22 37 22H16.5L11.134 26L11 22C4.92487 22 0 17.0751 0 11Z"
                fill="#BCFF2F"
            />
            <Path
                d="M11.9627 7H13.0373L12.9298 10.1164L15.6623 9.02968L16 10.0845L13.1754 10.9635L15.0789 13.3128L14.25 14L12.5 11.4749L10.75 14L9.92105 13.3128L11.8246 10.9635L9 10.0845L9.33772 9.02968L12.0855 10.1164L11.9627 7Z"
                fill={starFill}
            />
            <Path
                d="M22.9627 7H24.0373L23.9298 10.1164L26.6623 9.02968L27 10.0845L24.1754 10.9635L26.0789 13.3128L25.25 14L23.5 11.4749L21.75 14L20.9211 13.3128L22.8246 10.9635L20 10.0845L20.3377 9.02968L23.0855 10.1164L22.9627 7Z"
                fill={starFill}
            />
            <Path
                d="M33.9627 7H35.0373L34.9298 10.1164L37.6623 9.02968L38 10.0845L35.1754 10.9635L37.0789 13.3128L36.25 14L34.5 11.4749L32.75 14L31.9211 13.3128L33.8246 10.9635L31 10.0845L31.3377 9.02968L34.0855 10.1164L33.9627 7Z"
                fill={starFill}
            />
        </Svg>
    )
}

export default SecurityStarIcon
