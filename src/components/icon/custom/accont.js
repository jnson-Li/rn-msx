import { Icon, IIconProps } from 'native-base'
import { Path, Rect, G, Defs, ClipPath } from 'react-native-svg'

export default function AccontIcon(props) {
    return (
        <Icon viewBox="0 0 24 24" {...props}>
            <path
                d="M17.7481 3.93457C19.4341 3.9346 20.8135 5.31402 20.8135 7V12.748C20.8135 17.6146 16.8667 21.5615 12.0001 21.5615C7.13349 21.5615 3.18658 17.6146 3.18658 12.748C3.18661 7.88149 7.1335 3.93459 12.0001 3.93457H17.7481ZM14.6055 14.2422C14.5884 14.1661 9.41402 14.1661 9.39459 14.2422C9.39459 15.6983 10.5439 16.8867 12.0001 16.8867C13.4562 16.8867 14.6055 15.6983 14.6055 14.2422Z"
                // fill="#E2E2E2"
            />
        </Icon>
    )
}
