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
import { GluestackUIProvider } from '@/theme/gluestack-ui-provider'
import WalletConnectProvider from './src/components/AppkitWallet'

export default function App() {
    return (
        <Provider store={appStore}>
            <PersistGate persistor={persistor}>
                <GluestackUIProvider>
                    <SplashScreenPage>
                        <WalletConnectProvider>
                            <RootRouter />
                        </WalletConnectProvider>
                    </SplashScreenPage>
                </GluestackUIProvider>
            </PersistGate>
        </Provider>
    )
}
