import React from 'react'
import { HStack, VStack } from '@/components/ui'
import Icon from '@/components/Icon'
import { Text, View } from 'react-native'

const defaultLeft = {
    value: '',
    color: '',
    fontSize: '14px',
    fontWeight: '500',
    icon: '',
}
const defaultRight = {
    value: '',
    color: '',
    fontSize: '14px',
    fontWeight: '500',
    icon: '',
}

const isObject = (val) => {
    return val !== null && typeof val === 'object' && !Array.isArray(val)
}

const SettingRow = ({ leftContent, rightContent, ...props }) => {
    const leftcontent = isObject(leftContent) ? { ...defaultLeft, ...leftContent } : leftContent
    const rightcontent = isObject(rightContent)
        ? { ...defaultRight, ...rightContent }
        : rightContent
    return (
        <HStack className={`items-center justify-between ${props.className}`}>
            <HStack className="flex-row items-center justify-center">
                <Text
                    className={`text-[${leftcontent?.color || props.color}] text-[${leftcontent?.fontSize || props.fontSize}] font-[${leftcontent.fontWeight || props.fontWeight}]`}
                >
                    {isObject(leftContent) ? leftContent.value : leftcontent}
                </Text>
                <View>{leftcontent?.icon && leftcontent?.icon}</View>
            </HStack>
            <HStack className="flex-row items-center">
                <Text
                    className={`text-[${rightcontent?.color || props.color}] text-[${rightcontent?.fontSize || props.fontSize}] font-[${rightcontent.fontWeight || props.fontWeight}]`}
                >
                    {isObject(rightContent) ? rightContent.value : rightcontent}
                </Text>
                {rightcontent?.icon && rightcontent?.icon}
            </HStack>
        </HStack>
    )
}

export default SettingRow
