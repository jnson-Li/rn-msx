// import { OKXUniversalConnectUI } from '@okxconnect/ui'
import { useEffect, useState, useRef, AppState } from 'react'
// import { OKXUniversalProvider } from '@okxconnect/universal-provider'
const useWalletConnect = () => {
    const [isReady, setIsReady] = useState(false)
    const [isActive, setIsActive] = useState(false)

    const [OKXUniversalProvider, setOKXUniversalProvider] = useState(null)

    useEffect(() => {
        console.log('[ window.location ] >', window.location)
        // 动态导入模块
        const loadProvider = async () => {
            const { OKXUniversalProvider } = await import('@okxconnect/universal-provider')
            setOKXUniversalProvider(OKXUniversalProvider)
        }

        loadProvider()
    }, [])

    new Promise((resolve) => {
        const listener = AppState.addEventListener('change', (state) => {
            if (state === 'active') {
                // initConnect()
                setIsActive(true)
                listener.remove()
                resolve(null)
            }
        })
    })
    const initConnect = async () => {
        const ui = await OKXUniversalProvider.init({
            dappMetaData: {
                icon: 'https://static.okx.com/cdn/assets/imgs/247/58E63FEA47A2B7D7.png',
                name: 'OKX Connect Demo',
            },
            actionsConfiguration: {
                returnStrategy: 'tg://resolve',
                modals: 'all',
                tmaReturnUrl: 'back',
            },
            language: 'en_US',
            uiPreferences: {
                theme: THEME.LIGHT,
            },
        })
        console.log('[ universalUi ] >', ui)
    }

    const connectWallet = async () => {
        console.log('[ isReady ] >', isReady)
        var session = await OKXUniversalProvider.connect({
            namespaces: {
                solana: {
                    chains: [
                        'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp', // solana mainnet
                        //  "sonic:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp",// sonic mainnet
                        //  "solana:4uhcVJyU9pJkvQyS88uRDiswHXSCkY3z",// solana testnet
                        //  "sonic:4uhcVJyU9pJkvQyS88uRDiswHXSCkY3z",// sonic testnet ；
                    ],
                },
            },
        })
    }

    return { initConnect, connectWallet }
}

export default useWalletConnect
