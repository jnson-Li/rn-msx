import React, { useEffect, useState } from 'react'
import * as splash from 'expo-splash-screen'
import { ImageBackground } from 'react-native'

splash.preventAutoHideAsync()

const SplashScreenPage = ({ children }) => {
    const [appIsReady, setAppIsReady] = useState(false)

    useEffect(() => {
        async function prepare() {
            try {
                // 可以在这里处理一些初始化准备操作
                await new Promise((resolve) => setTimeout(resolve, 1000))
            } catch (e) {
                console.warn(e)
            } finally {
                setAppIsReady(true)
                await splash.hideAsync()
            }
        }

        prepare().catch(() => {
            // 忽略异常
        })
    }, [])

    if (!appIsReady) {
        return (
            <ImageBackground
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                }}
                resizeMode="cover"
                source={require('@/assets/images/splash.jpeg')}
            />
        )
    }

    return <>{children}</>
}

export default SplashScreenPage
