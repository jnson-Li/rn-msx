import React from 'react'
import { Circle, Path, Svg } from 'react-native-svg'

/**
 * 充值/提现详情页状态小图标（14px）：成功勾、处理中时钟、失败叉
 */
const TransactionStatusIcon = ({ type = 'processing', size = 14, color = '#F6A623' }) => {
    if (type === 'success') {
        return (
            <Svg width={size} height={size} viewBox="0 0 14 14" fill="none">
                <Circle cx="7" cy="7" r="6" stroke={color} strokeWidth="1.2" />
                <Path
                    d="M4.2 7.1L6.2 9.1L9.8 5.3"
                    stroke={color}
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </Svg>
        )
    }

    if (type === 'failed') {
        return (
            <Svg width={size} height={size} viewBox="0 0 14 14" fill="none">
                <Circle cx="7" cy="7" r="6" stroke={color} strokeWidth="1.2" />
                <Path
                    d="M5 5L9 9M9 5L5 9"
                    stroke={color}
                    strokeWidth="1.2"
                    strokeLinecap="round"
                />
            </Svg>
        )
    }

    return (
        <Svg width={size} height={size} viewBox="0 0 14 14" fill="none">
            <Circle cx="7" cy="7" r="6" stroke={color} strokeWidth="1.2" />
            <Path
                d="M7 4V7L9 8"
                stroke={color}
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </Svg>
    )
}

export default TransactionStatusIcon
