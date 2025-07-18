import React, { useState } from 'react'
import { Menu, MenuItem, MenuItemLabel } from '@/components/ui/menu'
import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'
import { View, Text } from 'react-native'
import { Image } from 'expo-image'

export default function DropdownMenu({
    trigger,
    options = [],
    onSelect,
    defaultSelectedKey,
    placement = 'bottom center',
    offset = 5,
    style = { borderWidth: 0 },
    className,
    isChain,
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
                    {!isChain ? (
                        <MenuItemLabel
                            style={{ color: jsTheme[theme].colorText, ...item.labelStyle }}
                        >
                            {item.label}
                        </MenuItemLabel>
                    ) : (
                        <View className={` flex-row gap-1 items-center justify-start`}>
                            <Image
                                source={item.label}
                                style={{
                                    width: 16,
                                    height: 16,
                                    borderRadius: 16,
                                }}
                                contentFit="contain"
                            />
                            <Text className="text-[--color-text] text-[12px]">{item.key}</Text>
                        </View>
                    )}
                </MenuItem>
            ))}
        </Menu>
    )
}
