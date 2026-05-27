import React from 'react'
import { Rect, Svg } from 'react-native-svg'

type UpdateVersionIconProps = {
    width?: number
    height?: number
    upColor?: string
    downColor?: string
}

const BrandDarkIcon = ({
    width = 68,
    height = 28,
    upColor = '#00C805',
    downColor = '#00C805',
}: UpdateVersionIconProps) => {
    return (
        <Svg width={width} height={height} viewBox="0 0 68 28" fill="none">
            <Rect x="7.55557" y="11.5" width="0.503704" height="7" fill={upColor} />
            <Rect x="6.54816" y="13.5" width="2.51852" height="3" fill={upColor} />
            <Rect x="14.1037" y="15.5" width="0.503704" height="11" fill={upColor} />
            <Rect x="13.0963" y="17" width="2.51852" height="8" fill={upColor} />
            <Rect x="27.2" y="19" width="0.503704" height="9" fill={upColor} />
            <Rect x="26.1926" y="20" width="2.51852" height="7" fill={upColor} />
            <Rect x="59.9407" y="12" width="0.503704" height="8.5" fill={upColor} />
            <Rect x="58.9333" y="13.5" width="2.51852" height="6" fill={upColor} />
            <Rect x="46.8444" width="0.503704" height="15.5" fill={downColor} />
            <Rect x="45.837" y="2" width="2.51852" height="12" fill={downColor} />
            <Rect x="53.3926" y="0.5" width="0.503704" height="19" fill={upColor} />
            <Rect x="52.3852" y="2" width="2.51852" height="16" fill={upColor} />
            <Rect x="33.7481" y="15" width="0.503704" height="12.5" fill={downColor} />
            <Rect x="32.7407" y="16.5" width="2.51852" height="10" fill={downColor} />
            <Rect x="66.4889" y="8.5" width="0.503704" height="12.5" fill={downColor} />
            <Rect x="65.4815" y="10" width="2.51852" height="10" fill={downColor} />
            <Rect x="20.6519" y="18" width="0.503704" height="6.5" fill={downColor} />
            <Rect x="19.6445" y="19.5" width="2.51852" height="4" fill={downColor} />
            <Rect x="40.2963" y="11.5" width="0.503704" height="5" fill={downColor} />
            <Rect x="39.2889" y="12.5" width="2.51852" height="3" fill={downColor} />
            <Rect x="1.00742" y="3.5" width="0.503704" height="14" fill={downColor} />
            <Rect y="5.5" width="2.51852" height="10" fill={downColor} />
        </Svg>
    )
}

export default BrandDarkIcon
