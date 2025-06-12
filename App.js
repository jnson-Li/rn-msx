import { StatusBar } from 'expo-status-bar'
import { ThemeContextProvider } from '@/theme/theme-context.js'
import Market from '@/views/market/index.js'
import './global.css'
import '@/utils/i18n.js'

export default function App() {
    return (
        <ThemeContextProvider>
            <Market />
            <StatusBar style="auto" />
        </ThemeContextProvider>
    )
}
