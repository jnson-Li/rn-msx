/**
 * DropdownMenu 下拉菜单组件
 *
 * 功能描述：
 * 一个可自定义的下拉菜单组件，支持主题切换、选项选择、自定义样式等功能
 *
 * @param {React.ReactNode} trigger - 触发下拉菜单的元素（按钮、图标等）
 * @param {Array} options - 菜单选项数组，每个选项包含：
 *   - key: 选项的唯一标识
 *   - label: 显示的文本内容
 *   - disabled: 是否禁用该选项（可选）
 *   - style: 选项的自定义样式（可选）
 *   - labelStyle: 文本的自定义样式（可选）
 *   - className: 选项的自定义类名（可选）
 * @param {Function} onSelect - 选择选项时的回调函数，参数为 (key, selectedOption)
 * @param {string} defaultSelectedKey - 默认选中的选项key
 * @param {string} placement - 下拉菜单的显示位置，默认为 'bottom center'
 * @param {number} offset - 下拉菜单与触发元素的偏移距离，默认为 5
 * @param {Object} style - 下拉菜单容器的自定义样式，默认为 { borderWidth: 0 }
 * @param {string} className - 下拉菜单容器的自定义类名
 * @param {string} highlightColor - 选中项的高亮颜色（可选，当前未使用）
 * @param {...any} rest - 其他传递给 Menu 组件的属性
 *
 * 使用示例：
 * <DropdownMenu
 *   trigger={<Button>选择选项</Button>}
 *   options={[
 *     { key: 'option1', label: '选项1' },
 *     { key: 'option2', label: '选项2', disabled: true },
 *     { key: 'option3', label: '选项3' }
 *   ]}
 *   onSelect={(key, option) => console.log('选择了:', key, option)}
 *   defaultSelectedKey="option1"
 * />
 */

import React, { useEffect, useState } from 'react'
import { Menu, MenuItem, MenuItemLabel } from '@/components/ui/menu'
import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'
import { View, Text } from 'react-native'
import { Image } from 'expo-image'
import { HStack, VStack } from '@/components/ui'

export default function DropdownMenu({
    trigger,
    options = [],
    onSelect,
    defaultSelectedKey,
    placement = 'bottom center',
    offset = 5,
    imageSize,
    style = { borderWidth: 0 },
    className,
    itemElement = 'Text',
    disabledKeys = [],
    highlightColor = '', // 可自定义高亮色
    ...rest
}) {
    const [selectedKey, setSelectedKey] = useState(
        defaultSelectedKey || (options[0] && options[0].key),
    )
    const theme = useSelector((state) => state.user.theme)

    const handleSelect = (key) => {
        setSelectedKey(key)
        const selectedOption = options.find((item) => item.key === key)
        onSelect && onSelect(key, selectedOption)
    }
    useEffect(() => {
        if (defaultSelectedKey) {
            setSelectedKey(defaultSelectedKey)
        }
    }, [defaultSelectedKey])

    return (
        <Menu
            placement={placement}
            offset={offset}
            style={{
                borderWidth: 1,
                borderColor: jsTheme[theme].bgColor,
                boxShadow:
                    theme === 'light'
                        ? '0px 4px 10px 0px rgba(0, 0, 0, 0.09)'
                        : 'rgba(255, 255, 255, 0.04)',
                ...style,
            }}
            disabledKeys={disabledKeys}
            className={className}
            onAction={handleSelect}
            {...rest}
            trigger={trigger}
        >
            {options.map((item) => (
                <MenuItem
                    key={item.key}
                    disabled={item.disabled}
                    style={
                        item.key === selectedKey
                            ? {
                                  ...(item.style || {}),
                                  backgroundColor: jsTheme[theme].colorBackgroundPrimary100,
                              }
                            : item.style
                    }
                    className={`${item.className} min-w-0 justify-start`}
                    textValue={item.label}
                >
                    {itemElement === 'Text' && (
                        <MenuItemLabel
                            style={{ color: jsTheme[theme].colorText, ...item.labelStyle }}
                        >
                            {item.label}
                        </MenuItemLabel>
                    )}
                    {itemElement === 'chainDefault' && (
                        <View className={`flex-row gap-1 items-center justify-start`}>
                            <Image
                                source={item.label}
                                style={{
                                    width: imageSize,
                                    height: imageSize,
                                    borderRadius: 16,
                                }}
                                contentFit="contain"
                            />
                            <Text className="text-[--color-text] text-[12px]">{item.key}</Text>
                        </View>
                    )}
                    {itemElement === 'chainAsset' && (
                        <HStack className="items-center justify-between w-full h-11">
                            <View className={`flex-row gap-1 items-center justify-start`}>
                                <Image
                                    source={item.label}
                                    style={{
                                        width: imageSize,
                                        height: imageSize,
                                        borderRadius: 16,
                                    }}
                                    contentFit="contain"
                                />
                                <Text className="text-[--color-text] text-[12px]">{item.key}</Text>
                            </View>
                            <VStack className="items-end justify-center gap-4">
                                <Text className="text-[--color-text] text-[12px]">
                                    {item.balance}
                                </Text>
                                <Text className="text-[--color-text]  text-[12px]">
                                    $ {item.price}
                                </Text>
                            </VStack>
                        </HStack>
                    )}
                </MenuItem>
            ))}
        </Menu>
    )
}
