import { useEffect } from 'react'
import SplashScreenPage from '@/views/globalpage/splash-screen'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import RootRouter from '@/navigation'
import { Provider } from 'react-redux'
import { PersistGate } from 'redux-persist/integration/react'
import { appStore, persistor } from '@/store/index'
import './global.css'
import '@/assets/css/public.css'
import '@/utils/i18n.js'
// import Layout from '@/layout'
import { GluestackUIProvider } from '@/theme/gluestack-ui-provider'
import WalletConnectProvider from '@/components/WalletConnectProvider'
// index.js
import { getRandomValues as expoCryptoGetRandomValues } from 'expo-crypto'
import { Buffer } from 'buffer'
global.Buffer = Buffer

// getRandomValues polyfill
class Crypto {
    getRandomValues = expoCryptoGetRandomValues
}

const webCrypto = typeof crypto !== 'undefined' ? crypto : new Crypto()

;(() => {
    if (typeof crypto === 'undefined') {
        Object.defineProperty(window, 'crypto', {
            configurable: true,
            enumerable: true,
            get: () => webCrypto,
        })
    }
})()

export default function App() {
    return (
        <Provider store={appStore}>
            <PersistGate persistor={persistor}>
                <WalletConnectProvider>
                    <GestureHandlerRootView>
                        <GluestackUIProvider>
                            <SplashScreenPage>
                                <RootRouter />
                            </SplashScreenPage>
                        </GluestackUIProvider>
                    </GestureHandlerRootView>
                </WalletConnectProvider>
            </PersistGate>
        </Provider>
    )
}
