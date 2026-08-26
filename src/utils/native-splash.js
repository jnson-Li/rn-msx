import * as SplashScreen from 'expo-splash-screen'

let hasHiddenNativeSplash = false

/** 关掉原生启动页（幂等）。业务启动页 logo 就绪后调用。 */
export async function hideNativeSplashOnce() {
    if (hasHiddenNativeSplash) return

    try {
        await SplashScreen.hideAsync()
    } catch (e) {
    } finally {
        hasHiddenNativeSplash = true
    }
}
