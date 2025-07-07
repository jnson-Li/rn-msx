import React, { useState } from 'react'
import { Menu, MenuItem, MenuItemLabel } from '@/components/ui/menu'
import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'
export default function DropdownMenu({
    trigger,
    options = [],
    onSelect,
    defaultSelectedKey,
    placement = 'bottom center',
    offset = 5,
    style = { borderWidth: 0 },
    className,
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
                    className={`${item.className} min-w-0 justify-center`}
                    textValue={item.label}
                >
                    <MenuItemLabel style={{ color: jsTheme[theme].colorText, ...item.labelStyle }}>
                        {item.label}
                    </MenuItemLabel>
                </MenuItem>
            ))}
        </Menu>
    )
}
