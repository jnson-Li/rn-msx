import { useEffect } from 'react'
import { StatusBar } from 'expo-status-bar'
import { ThemeContextProvider } from '@/theme/theme-context.js'
import RootRouter from '@/navigation'
import { Provider } from 'react-redux'
import { PersistGate } from 'redux-persist/integration/react'
import { appStore, persistor } from '@/store/index'
import { NativeBaseProvider } from 'native-base'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { SafeAreaView } from 'react-native-safe-area-context'
import './global.css'
import '@/utils/i18n.js'
import * as Font from 'expo-font'

export default function App() {
    useEffect(() => {
        Font.loadAsync({
            iconfont: require('@/assets/iconfont/iconfont.ttf'),
        }).then(() => setReady(true))
    }, [])
    return (
        <Provider store={appStore}>
            <PersistGate persistor={persistor}>
                <ThemeContextProvider>
                    <SafeAreaProvider>
                        <SafeAreaView style={{ flex: 1 }}>
                            <NativeBaseProvider>
                                <StatusBar style="auto" />
                                <RootRouter />
                            </NativeBaseProvider>
                        </SafeAreaView>
                    </SafeAreaProvider>
                </ThemeContextProvider>
            </PersistGate>
        </Provider>
    )
}
