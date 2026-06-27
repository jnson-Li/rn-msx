import { Platform } from 'react-native'
import * as Linking from 'expo-linking'

export const openXShare = async (message) => {
    const encodedMessage = encodeURIComponent(message)
    const appUrl = `twitter://post?message=${encodedMessage}`
    const webUrl = `https://x.com/intent/post?text=${encodedMessage}`

    if (Platform.OS === 'ios' || Platform.OS === 'android') {
        try {
            const canOpen = await Linking.canOpenURL(appUrl)
            if (canOpen) {
                await Linking.openURL(appUrl)
                return
            }
        } catch (error) {
            console.warn('X app deep link unavailable, fallback to web:', error)
        }
    }

    await Linking.openURL(webUrl)
}
