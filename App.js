import { useEffect } from 'react'
import { ThemeContextProvider } from '@/theme/theme-context.js'
import SplashScreen from '@/views/globalpage/splash-screen'
import RootRouter from '@/navigation'
import { Provider } from 'react-redux'
import { PersistGate } from 'redux-persist/integration/react'
import { appStore, persistor } from '@/store/index'
import { NativeBaseProvider } from 'native-base'
import './global.css'
import '@/assets/css/public.css'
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
                    <NativeBaseProvider>
                        <SplashScreen>
                            <RootRouter />
                        </SplashScreen>
                    </NativeBaseProvider>
                </ThemeContextProvider>
            </PersistGate>
        </Provider>
    )
}
