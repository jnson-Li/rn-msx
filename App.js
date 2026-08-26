import { useFonts } from 'expo-font'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import RootRouter from '@/navigation'
// [REGION-RWA-FILTER] 回退：删下一行 import
import RegionCountryBootstrap from '@/components/RegionCountryBootstrap'
import ContractWsV2Bootstrap from '@/components/ContractWsV2Bootstrap'
import SpotOrderBookWhitelistBootstrap from '@/components/SpotOrderBookWhitelistBootstrap'
import MiniTickerBootstrap from '@/features/market/realtime/MiniTickerBootstrap'
import ServerClockBootstrap from '@/features/server-clock/ServerClockBootstrap'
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
import AppVersionGateProvider from '@/components/AppVersionGate'
import ModalStackProvider from '@/components/ModalStackProvider'
// import { bootstrapApiDomain } from '@/api/api-domain-selector'
globalThis.RNFB_SILENCE_MODULAR_DEPRECATION_WARNINGS = true
// bootstrapApiDomain()
export default function App() {
    const [fontsLoaded, fontError] = useFonts({
        iconfont: require('@/assets/iconfont/iconfont.ttf'),
        androidFont: require('@/assets/fonts/NotoSansSC-Regular.ttf'),
        androidFontMedium: require('@/assets/fonts/NotoSansSCVariableFontwght.ttf'),
        TestMartinaPlantijn: require('@/assets/fonts/TestMartinaPlantijn.otf'),
        MaisonNeueMedium: require('@/assets/fonts/MaisonNeueMedium.otf'),
        MaisonNeueBook: require('@/assets/fonts/MaisonNeueBook.otf'),
        MaisonNeueDemi: require('@/assets/fonts/MaisonNeueDemi.otf'),
    })
    const fontsReady = fontsLoaded || !!fontError

    return (
        <Provider store={appStore}>
            <PersistGate loading={null} persistor={persistor}>
                {/* [REGION-RWA-FILTER] 回退：删下一行组件 */}
                <RegionCountryBootstrap />
                <ContractWsV2Bootstrap />
                <SpotOrderBookWhitelistBootstrap />
                <ServerClockBootstrap />
                <MiniTickerBootstrap />
                <SafeAreaProvider>
                    <GestureHandlerRootView>
                        <GluestackUIProvider>
                            <WebViewProvider>
                                <ModalStackProvider>
                                    <AppVersionGateProvider>
                                        <WebViewSync />
                                        {fontsReady ? <RootRouter /> : null}
                                    </AppVersionGateProvider>
                                </ModalStackProvider>
                            </WebViewProvider>
                        </GluestackUIProvider>
                    </GestureHandlerRootView>
                </SafeAreaProvider>
            </PersistGate>
        </Provider>
    )
}
