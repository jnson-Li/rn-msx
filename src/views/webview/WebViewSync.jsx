import { use, useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { syncToken, syncTheme, syncLanguage } from './sync'
import AsyncStorage from '@react-native-async-storage/async-storage'

export default function WebViewSync() {
    const [token, setToken] = useState(null)
    const theme = useSelector((state) => state.user.theme)
    const isLoggedIn = useSelector((state) => state.user.isLoggedIn)
    const language = useSelector((state) => state.user.language)
    useEffect(() => {
        let cancelled = false
        const init = async () => {
            const storedToken = await AsyncStorage.getItem('token')
            if (!cancelled) setToken(storedToken || '')
        }
        init()
        return () => {
            cancelled = true
        }
    }, [isLoggedIn])

    // ✅ token 同步
    useEffect(() => {
        // token 可能为 ''（退出登录/清理场景），也需要同步到 H5
        console.log('[RN] sync token -> H5', token)
        syncToken(token || '')
    }, [token])

    // ✅ theme 同步
    useEffect(() => {
        console.log('[RN] sync theme -> H5', theme)
        syncTheme(theme || 'light')
    }, [theme])

    useEffect(() => {
        syncLanguage(language)
    }, [language])

    return null
}
