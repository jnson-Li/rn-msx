import * as SplashScreen from 'expo-splash-screen'

// 尽早拦住自动隐藏；真正关闭只在业务启动页里做
SplashScreen.preventAutoHideAsync().catch(() => {})
try {
    SplashScreen.setOptions({ duration: 0, fade: false })
} catch (e) {}
