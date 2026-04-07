// import SplashScreenPage from '@/views/globalpage/splash-screen'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import RootRouter from '@/navigation'
// [REGION-RWA-FILTER] 回退：删下一行 import
import RegionCountryBootstrap from '@/components/RegionCountryBootstrap'
import GlobalIpRestrictionGuard from '@/components/GlobalIpRestrictionGuard'
import { Provider } from 'react-redux'
import { PersistGate } from 'redux-persist/integration/react'
import { appStore, persistor } from '@/store/index'
import './global.css'
import '@/assets/css/public.css'
import '@/utils/i18n.js'
import '@/utils/easUpdate.js'
import WebViewProvider from '@/views/webview/WebViewProvider'
import WebViewSync from '@/views/webview/WebViewSync'
import { GluestackUIProvider } from '@/theme/gluestack-ui-provider'
import EasUpdateBootstrap from '@/components/EasUpdateBootstrap'
globalThis.RNFB_SILENCE_MODULAR_DEPRECATION_WARNINGS = true
export default function App() {
    return (
        <Provider store={appStore}>
            <PersistGate loading={null} persistor={persistor}>
                {/* [REGION-RWA-FILTER] 回退：删下一行组件 */}
                <RegionCountryBootstrap />
                <SafeAreaProvider>
                    <GestureHandlerRootView>
                        <GluestackUIProvider>
                            <EasUpdateBootstrap />
                            <WebViewProvider>
                                <WebViewSync />
                                <RootRouter />
                            </WebViewProvider>
                            <GlobalIpRestrictionGuard />
                        </GluestackUIProvider>
                    </GestureHandlerRootView>
                </SafeAreaProvider>
            </PersistGate>
        </Provider>
    )
}
