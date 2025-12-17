import React from 'react'
import { Path, Svg, G, Defs, Rect, ClipPath } from 'react-native-svg'
import { useSelector, useDispatch } from 'react-redux'

const ContractIconActive = ({ borderColor, fillColor, size = 18 }) => {
    const theme = useSelector((state) => state.user.theme)

    return (
        <Svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Path
                d="M18.3848 16.5305L9.29949 7.44058H15.4142L13.5817 9.274L19.2528 14.9479L20.5259 16.2024C21.1528 14.9383 21.5 13.5102 21.5 12.0048C21.5 6.75546 17.2467 2.5 12 2.5C9.21269 2.5 6.70508 3.7062 4.95939 5.61681L5.32589 5.91595L15.4142 16.0094H9.29949L11.132 14.176L5.24873 8.28974L3.93706 6.96775C3.02081 8.42484 2.5 10.1425 2.5 11.9952C2.5 17.2445 6.7533 21.5 12 21.5C15.0959 21.5 17.8447 20.014 19.5807 17.727L18.3848 16.5305Z"
                fill={theme == 'dark' ? '#fff' : '#000'}
            />
        </Svg>
    )
}

export default ContractIconActive
