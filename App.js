import { StatusBar } from 'expo-status-bar'
import { ThemeProvider } from '@/hooks/useThemeContext.js'
import Main from '@/views/main.js'
import './global.css'
import '@/utils/i18n.js'

export default function App() {
    return (
        <ThemeProvider>
            <Main />
            <StatusBar style="auto" />
        </ThemeProvider>
    )
}
