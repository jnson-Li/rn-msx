import * as SplashScreen from 'expo-splash-screen'

let hasHiddenNativeSplash = false

export async function hideNativeSplashOnce() {
    if (hasHiddenNativeSplash) return

    try {
        await SplashScreen.hideAsync()
    } catch (e) {
    } finally {
        hasHiddenNativeSplash = true
    }
}
