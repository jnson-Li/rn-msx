import React from 'react'
import { HStack } from '@/components/ui'
import { proportStyles } from '@/styles/proportStyles'
import { Text, View } from 'react-native'

const colorMap = {
    green: '--color-text-up',
    red: '--color-text-down',
    black: '--color-text',
    grey: '--color-text-subtle',
    weak: '--color-text-weak',
    primary: '--color-text-primary',
    disable: '--color-background-primary100',
}
const fontSizeMap = { sm: proportStyles.fs12, md: proportStyles.fs14, lg: proportStyles.fs16 }
const fontWeightMap = { thin: '100', normal: '400', medium: '500', bold: '600' }

function getTextClassName({ color = 'black', weight = 'normal', width = '' }) {
    return [
        color ? `text-[${colorMap[color] || color}]` : '',
        weight ? `font-[${fontWeightMap[weight] || weight}]` : '',
        width ? `w-[${width}]` : '',
    ].join(' ')
}

function getTextSizeStyle(size = 'md') {
    if (fontSizeMap[size]) return fontSizeMap[size]
    const numericSize = Number(String(size).replace('px', ''))
    if (!Number.isFinite(numericSize)) return undefined
    return proportStyles[`fs${numericSize}`]
}

const SettingRow = ({ leftContent = {}, rightContent = {}, className = '' }) => (
    <HStack className={`items-center justify-between  ${className}`}>
        <HStack className="flex-row items-end gap-1">
            <Text
                className={getTextClassName(leftContent)}
                style={getTextSizeStyle(leftContent.size)}
            >
                {leftContent.value}
            </Text>
            {/* The specified child already has a parent. You must call removeView() on the child's parent first. 解决这个报错 */}
            {leftContent.icon && (
                <View>{React.cloneElement(leftContent.icon, { key: 'left-icon' })}</View>
            )}
            {/* {leftContent.icon && <View>{leftContent.icon}</View>} */}
        </HStack>
        <HStack className="flex-row items-center gap-1">
            <Text
                className={getTextClassName(rightContent)}
                style={getTextSizeStyle(rightContent.size)}
            >
                {rightContent.value}
            </Text>
            {/* The specified child already has a parent. You must call removeView() on the child's parent first */}
            {rightContent.icon && (
                <View>{React.cloneElement(rightContent.icon, { key: 'right-icon' })}</View>
            )}
            {/* {rightContent.icon && <View>{rightContent.icon}</View>} */}
        </HStack>
    </HStack>
)

export default SettingRow
