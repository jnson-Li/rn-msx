import type { ReactNode } from 'react'
import type { StyleProp, TextStyle } from 'react-native'

export interface DashedUnderlineTextProps {
    children: ReactNode
    style?: StyleProp<TextStyle>
    dashColor?: string
    dashLength?: number
    dashGap?: number
    strokeWidth?: number
    subtle?: boolean
    className?: string
}

declare function DashedUnderlineText(props: DashedUnderlineTextProps): ReactNode

export default DashedUnderlineText
