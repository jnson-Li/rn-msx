import React from 'react'
import { Path, Svg } from 'react-native-svg'

type EditIconProps = {
    fill?: string
}

const EditIcon = ({ fill = 'white' }: EditIconProps) => {
    return (
        <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <Path
                d="M11.95 6.6L17.65 12.3L9.95 20H4.25V14.3L11.95 6.6ZM11.95 9.5L6.25 15.2V18H9.05L14.75 12.3L11.95 9.5ZM13.7717 4.82948C14.2596 4.36875 15.0264 4.3831 15.4966 4.86175L19.4113 8.84631C19.8757 9.31901 19.8723 10.0777 19.4038 10.5462C18.9322 11.0178 18.1678 11.0178 17.6962 10.5462L13.7465 6.59649C13.2556 6.10557 13.267 5.30618 13.7717 4.82948Z"
                fill={fill}
            />
        </Svg>
    )
}

export default EditIcon
