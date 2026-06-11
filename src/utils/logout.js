import AsyncStorage from '@react-native-async-storage/async-storage'
import { appStore, persistor, resetAppSession } from '@/store'
import { syncToken } from '@/views/webview/sync'
import { navigationRef } from '@/navigation/navigation'
import { WITHDRAW_ADDRESS_TIP_DISMISSED_UNTIL_KEY } from '@/constants/storageKeys'

let isForceLoggingOut = false

export async function clearSessionAndLogout() {
    appStore.dispatch(resetAppSession())
    syncToken('')

    await AsyncStorage.removeItem('token')
    await AsyncStorage.removeItem(WITHDRAW_ADDRESS_TIP_DISMISSED_UNTIL_KEY)
    await persistor.flush()
}

export async function forceLogoutToLogin() {
    if (isForceLoggingOut) return

    try {
        isForceLoggingOut = true
        const { clearServiceToken } = require('@/utils/intercom')
        await clearServiceToken()
        await clearSessionAndLogout()

        if (navigationRef.isReady()) {
            navigationRef.reset({
                index: 0,
                routes: [{ name: 'Login' }],
            })
        }
    } finally {
        setTimeout(() => {
            isForceLoggingOut = false
        }, 1000)
    }
}
