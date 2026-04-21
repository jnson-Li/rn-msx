import React from 'react'
import { Circle, Svg, Path } from 'react-native-svg'
import { useSelector } from 'react-redux'

type CloseIconProps = {
    size?: number
    fill?: string
}

const XIcon = ({ size = 20, fill }: CloseIconProps) => {
    return (
        <Svg width={size} height={size} viewBox="0 0 19 17" fill="none">
            <Path
                d="M14.8111 0.000929809H17.6946L11.3947 7.20096L18.8058 17H13.0034L8.4563 11.0572L3.2555 16.9991H0.371021L7.10983 9.29783L0 0H5.95028L10.0585 5.43234L14.8101 0L14.8111 0.000929809ZM13.7984 15.2732H15.3969L5.08084 1.63565H3.36708L13.7984 15.2732Z"
                fill="white"
            />
        </Svg>
    )
}

export default XIcon
