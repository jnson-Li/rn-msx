import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector, useDispatch } from 'react-redux'

const FilterIcon = ({ borderColor, fillColor, size = 18 }) => {
    const theme = useSelector((state) => state.user.theme)

    return (
        <Svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
        >
            <Path
                d="M13.3333 3.75H17.5V5.41667H13.3333V3.75ZM12.2917 2.5V6.66667H10.625V2.5H12.2917Z"
                fill={theme === 'light' ? '#000' : '#fff'}
            />
            <Path
                d="M2.5 3.75H12.0833V5.41667H2.5V3.75ZM2.5 9.16667H6.66667V10.8333H2.5V9.16667ZM9.375 7.91667V12.0833H7.70833V7.91667H9.375Z"
                fill={theme === 'light' ? '#000' : '#fff'}
            />
            <Path
                d="M7.9165 9.16602H17.4998V10.8327H7.9165V9.16602ZM13.3332 14.3743H17.4998V16.041H13.3332V14.3743ZM12.2915 13.1243V17.291H10.6248V13.1243H12.2915Z"
                fill={theme === 'light' ? '#000' : '#fff'}
            />
            <Path
                d="M2.5 14.375H12.0833V16.0417H2.5V14.375Z"
                fill={theme === 'light' ? '#000' : '#fff'}
            />
        </Svg>
    )
}

export default FilterIcon
