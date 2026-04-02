import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector, useDispatch } from 'react-redux'
const SearchInputCancel = ({ size = 20, fill }) => {
    const fillColor = fill
        ? fill
        : useSelector((state) => (state.user.theme === 'light' ? '#000' : '#fff'))
    return (
        <Svg
            width="17"
            height="17"
            viewBox="0 0 17 17"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Path
                d="M8.33333 16.6667C3.73096 16.6667 0 12.9357 0 8.33333C0 3.73096 3.73096 0 8.33333 0C12.9357 0 16.6667 3.73096 16.6667 8.33333C16.6667 12.9357 12.9357 16.6667 8.33333 16.6667ZM8.33333 7.15483L5.97631 4.7978L4.7978 5.97631L7.15483 8.33333L4.7978 10.6903L5.97631 11.8688L8.33333 9.51183L10.6903 11.8688L11.8688 10.6903L9.51183 8.33333L11.8688 5.97631L10.6903 4.7978L8.33333 7.15483Z"
                fill={fillColor}
                fill-opacity="0.9"
            />
        </Svg>
    )
}

export default SearchInputCancel
