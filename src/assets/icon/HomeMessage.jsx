import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector, useDispatch } from 'react-redux'

const HomeMessage = ({ borderColor, fillColor, size = 18 }) => {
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
                d="M14.5925 20.3396V22.4244H9.45603V20.3396H14.591H14.5925ZM2.14551 18.7015V16.6167H4.4075V10.7494C4.40772 8.95889 5.06469 7.2284 6.25804 5.8749C7.4514 4.52141 9.10126 3.63554 10.9054 3.37954V1.57617H13.0279V3.37359C14.8411 3.62059 16.5021 4.50357 17.7042 5.85953C18.9063 7.21549 19.5684 8.95286 19.5683 10.7509V16.6167H21.8545V18.7015H2.14551ZM11.9879 5.38842C10.5404 5.38842 9.15213 5.95324 8.12858 6.95861C7.10503 7.96399 6.53 9.32758 6.53 10.7494V16.6167H17.4458V10.7494C17.4458 9.32758 16.8707 7.96399 15.8472 6.95861C14.8236 5.95324 13.4354 5.38842 11.9879 5.38842Z"
                fill={theme === 'light' ? '#000' : '#fff'}
                stroke={theme === 'light' ? '#000' : '#fff'}
                strokeWidth="0.2"
            />
        </Svg>
    )
}

export default HomeMessage
