import { View } from 'react-native'
import React, { createContext, useCallback, useState } from 'react'
import { themes } from '@/theme/theme.js'
import { useColorScheme } from 'nativewind'

// 创建上下文（初始值设为空对象）
export const ThemeContext = createContext({})

export const ThemeContextProvider = ({ children }) => {
    const { setColorScheme } = useColorScheme()
    const [theme, setTheme] = useState('light')

    const toggleTheme = useCallback(() => {
        if (theme === 'light') {
            setTheme('dark')
            setColorScheme('dark')
        } else {
            setTheme('light')
            setColorScheme('light')
        }
    }, [theme])

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme }}>
            <View style={themes[theme]} className="flex-1">
                {children}
            </View>
        </ThemeContext.Provider>
    )
}
