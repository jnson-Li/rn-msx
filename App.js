import { StatusBar } from 'expo-status-bar'
import { ThemeContextProvider } from '@/theme/theme-context.js'
import RootRouter from '@/navigation'
import './global.css'
import '@/utils/i18n.js'

export default function App() {
    return (
        <ThemeContextProvider>
            <RootRouter />
            <StatusBar style="auto" />
        </ThemeContextProvider>
    )
}
