import React from 'react'
import { HStack } from '@/components/ui'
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
const fontSizeMap = { sm: '12px', md: '14px', lg: '16px' }
const fontWeightMap = { thin: '100', normal: '400', medium: '500', bold: '600' }

function getStyle({ color = 'black', size = 'md', weight = 'normal', width = '' }) {
    return [
        color ? `text-[${colorMap[color] || color}]` : '',
        size ? `text-[${fontSizeMap[size] || size}]` : '',
        weight ? `font-[${fontWeightMap[weight] || weight}]` : '',
        width ? `w-[${width}]` : '',
    ].join(' ')
}

const SettingRow = ({ leftContent = {}, rightContent = {}, className = '' }) => (
    <HStack className={`items-center justify-between  ${className}`}>
        <HStack className="flex-row items-end gap-1">
            <Text className={getStyle(leftContent)}>{leftContent.value}</Text>
            {/* The specified child already has a parent. You must call removeView() on the child's parent first. 解决这个报错 */}
            {leftContent.icon && (
                <View>{React.cloneElement(leftContent.icon, { key: 'left-icon' })}</View>
            )}
            {/* {leftContent.icon && <View>{leftContent.icon}</View>} */}
        </HStack>
        <HStack className="flex-row items-center gap-1">
            <Text className={getStyle(rightContent)}>{rightContent.value}</Text>
            {/* The specified child already has a parent. You must call removeView() on the child's parent first */}
            {rightContent.icon && (
                <View>{React.cloneElement(rightContent.icon, { key: 'right-icon' })}</View>
            )}
            {/* {rightContent.icon && <View>{rightContent.icon}</View>} */}
        </HStack>
    </HStack>
)

export default SettingRow
