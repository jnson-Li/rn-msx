import { useContext } from 'react'
import { ThemeContext } from '@/theme/theme-context.js'

export function useTheme() {
    const { theme, toggleTheme } = useContext(ThemeContext)
    return { theme, toggleTheme }
}
