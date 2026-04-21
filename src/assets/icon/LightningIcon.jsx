import React from 'react'
import { useSelector } from 'react-redux'
import { Path, Svg } from 'react-native-svg'

const LightningIcon = ({ width = 20, height = 20, fill }) => {
    const theme = useSelector((state) => state.user.theme)
    const fillColor = fill ?? (theme === 'dark' ? '#BCFF2F' : '#55B813')

    return (
        <Svg
            xmlns="http://www.w3.org/2000/svg"
            width={width}
            height={height}
            viewBox="0 0 20 20"
            fill="none"
        >
            <Path
                d="M8.07797 11.2787H5.13297C4.74839 11.2787 4.48297 10.8938 4.62005 10.5346L7.54589 2.85333C7.58547 2.74946 7.65567 2.66006 7.74719 2.59696C7.83871 2.53387 7.94723 2.50006 8.05839 2.5H12.9971C13.3867 2.5 13.6521 2.89458 13.5051 3.25542L11.8009 7.43792H15.0092C15.4809 7.43792 15.7326 7.99417 15.4213 8.34875L7.55714 17.3104C7.17464 17.7458 6.46547 17.3683 6.61422 16.8079L8.07797 11.2787Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default LightningIcon
