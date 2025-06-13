import { StatusBar } from 'expo-status-bar'
import { ThemeContextProvider } from '@/theme/theme-context.js'
import RootRouter from '@/navigation'
import { Provider } from 'react-redux'
import { PersistGate } from 'redux-persist/integration/react'
import { appStore, persistor } from '@/store/index'
import './global.css'
import '@/utils/i18n.js'

export default function App() {
    return (
        <Provider store={appStore}>
            <PersistGate persistor={persistor}>
                <ThemeContextProvider>
                    <RootRouter />
                    <StatusBar style="auto" />
                </ThemeContextProvider>
            </PersistGate>
        </Provider>
    )
}
