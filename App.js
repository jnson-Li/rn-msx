import { useEffect } from 'react'
import { ThemeContextProvider } from '@/theme/theme-context.js'
import * as SplashScreenPage from '@/views/globalpage/splash-screen'
import RootRouter from '@/navigation'
import { Provider } from 'react-redux'
import { PersistGate } from 'redux-persist/integration/react'
import { appStore, persistor } from '@/store/index'
import { NativeBaseProvider } from 'native-base'
import './global.css'
import '@/assets/css/public.css'
import '@/utils/i18n.js'
// import Layout from '@/layout'
import { useFonts } from 'expo-font'
import * as SplashScreen from 'expo-splash-screen'

export default function App() {
    const [loaded, error] = useFonts({
        iconfont: require('@/assets/iconfont/iconfont.ttf'),
    })

    useEffect(() => {
        if (loaded || error) {
            SplashScreen.hideAsync()
        }
    }, [loaded, error])

    if (!loaded && !error) {
        return null
    }
    return (
        <Provider store={appStore}>
            <PersistGate persistor={persistor}>
                <ThemeContextProvider>
                    <NativeBaseProvider>
                        <SplashScreenPage>
                            <RootRouter />
                        </SplashScreenPage>
                    </NativeBaseProvider>
                </ThemeContextProvider>
            </PersistGate>
        </Provider>
    )
}
