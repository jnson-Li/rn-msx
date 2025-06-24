import { useEffect } from 'react'
import SplashScreenPage from '@/views/globalpage/splash-screen'
import RootRouter from '@/navigation'
import { Provider } from 'react-redux'
import { PersistGate } from 'redux-persist/integration/react'
import { appStore, persistor } from '@/store/index'
import './global.css'
import '@/assets/css/public.css'
import '@/utils/i18n.js'
// import Layout from '@/layout'
import { useFonts } from 'expo-font'
import * as SplashScreen from 'expo-splash-screen'
import { GluestackUIProvider } from '@/theme/gluestack-ui-provider'

export default function App() {
    const [loaded, error] = useFonts({
        iconfont: require('@/assets/iconfont/iconfont.otf'),
    })

    useEffect(() => {
        // 在应用启动时调用
        //  persistor.purge() // 清除旧缓存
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
                <GluestackUIProvider>
                    <SplashScreenPage>
                        <RootRouter />
                    </SplashScreenPage>
                </GluestackUIProvider>
            </PersistGate>
        </Provider>
    )
}
