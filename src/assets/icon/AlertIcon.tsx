import React from 'react'
import { ClipPath, Defs, G, Path, Rect, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'

type AlertIconProps = {
    fill?: string
}

const AlertIcon = ({ fill }: AlertIconProps) => {
    const theme = useSelector((state: { user: { theme: string } }) => state.user.theme)
    const palette = theme === 'dark' ? jsTheme.dark : jsTheme.light
    const fillColor = fill ?? palette.colorText

    return (
        <Svg width="25" height="25" viewBox="0 0 25 25" fill="none">
            <G clipPath="url(#clip0_16478_53032)">
                <Path
                    d="M14.9246 21.4087V23.7608H9.12961V21.4087H14.9229H14.9246ZM0.881836 19.5606V17.2085H3.43382V10.589C3.43408 8.56896 4.17527 6.61661 5.52162 5.0896C6.86797 3.56258 8.72935 2.56313 10.7648 2.27432V0.239746H13.1594V2.2676C15.205 2.54626 17.079 3.54246 18.4352 5.07226C19.7915 6.60206 20.5385 8.56217 20.5383 10.5907V17.2085H23.1176V19.5606H0.881836ZM11.9861 4.54074C10.353 4.54074 8.78675 5.17797 7.63197 6.31224C6.47719 7.44652 5.82845 8.98492 5.82845 10.589V17.2085H18.1437V10.589C18.1437 8.98492 17.4949 7.44652 16.3401 6.31224C15.1854 5.17797 13.6192 4.54074 11.9861 4.54074Z"
                    fill={fillColor}
                />
            </G>
            <Defs>
                <ClipPath id="clip0_16478_53032">
                    <Rect width="24.8205" height="24.8205" fill="white" />
                </ClipPath>
            </Defs>
        </Svg>
    )
}

export default AlertIcon
