import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector, useDispatch } from 'react-redux'
const SearchIcon = ({ size = 16, fill }) => {
    const fillColor = fill
        ? fill
        : useSelector((state) => (state.user.theme === 'light' ? '#AFAFAF' : '#AFAFAF'))
    return (
        <Svg
            width="16"
            height="15"
            viewBox="0 0 16 15"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Path
                d="M6.11719 0C9.50527 0 12.2351 2.72917 12.2354 6.11719C12.2354 7.45689 11.8065 8.69254 11.0811 9.69824L15.2803 13.6689L13.9502 15.001L9.75977 11.0381C8.74333 11.7904 7.48392 12.2354 6.11719 12.2354C2.72917 12.2351 0 9.50527 0 6.11719C0.000246836 2.72932 2.72932 0.000246838 6.11719 0ZM6.11719 1.88281C3.76461 1.88306 1.88306 3.76461 1.88281 6.11719C1.88281 8.46998 3.76446 10.3523 6.11719 10.3525C8.47013 10.3525 10.3525 8.47013 10.3525 6.11719C10.3523 3.76446 8.46998 1.88281 6.11719 1.88281Z"
                fill={fillColor}
                fillOpacity="0.9"
            />
        </Svg>
    )
}

export default SearchIcon

