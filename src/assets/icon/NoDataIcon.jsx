import React from 'react'
import { Svg, Path } from 'react-native-svg'
import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'

const NoDataIcon = ({ size = 92, fill }) => {
    const theme = useSelector((state) => state.user.theme)
    const isDark = theme === 'dark'
    const defaultColor = isDark ? 'rgba(255, 255, 255, 0.40)' : '#AFAFAF'
    const fillColor = fill || defaultColor

    return (
        <Svg
            width={size}
            height={(size * 65) / 92}
            viewBox="0 0 92 65"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Path
                d="M80.1514 4.85645L80.4668 5.02832L90.748 17.1787L91.209 17.7236L90.5391 17.9707L56.0391 30.667L55.6465 30.8115L55.4346 30.4502L47.085 16.1777V63.375L79.585 49.8662V22.0723H80.585V50.2002L80.2773 50.6621L46.7773 64.5859L46.3994 64.5889L12.3994 51L12.085 50.5361V23.7402L0.709961 20.0078L0 19.7754L0.486328 19.208L12.2051 5.53418L12.5 5.36621L43.7812 0.00195312L43.9326 0L80.1514 4.85645ZM33.7646 30.501L33.5488 30.7842L33.21 30.6729L13.085 24.0684V50.1963L46.085 63.3857V14.4678L46.0303 14.375L33.7646 30.501ZM1.73242 19.29L33.1836 29.6113L45.2158 13.792L12.7676 6.41309L1.73242 19.29ZM46.8564 13.8066L46.9609 13.9854H47.085V14.1963L56.0859 29.583L89.5225 17.2783L79.9014 5.90918L46.8564 13.8066ZM15.1426 5.92773L46.0811 12.9639L77.3555 5.48926L43.8779 1L15.1426 5.92773Z"
                fill={fillColor}
                // fillOpacity={!fill && isDark ? 0.4 : 1}
            />
        </Svg>
    )
}

export default NoDataIcon
