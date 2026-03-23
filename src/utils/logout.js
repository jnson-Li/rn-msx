import AsyncStorage from '@react-native-async-storage/async-storage'
import { appStore, persistor, resetAppSession } from '@/store'
import { syncToken } from '@/views/webview/sync'

export async function clearSessionAndLogout() {
    appStore.dispatch(resetAppSession())
    syncToken('')

    await AsyncStorage.removeItem('token')
    await persistor.flush()
}
