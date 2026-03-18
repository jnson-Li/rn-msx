import { useEffect } from 'react'
import { useSelector } from 'react-redux'
import { syncToken, syncTheme } from './sync'

export default function WebViewSync() {
    const token = useSelector((state) => state.user.token)
    const theme = useSelector((state) => state.user.theme)

    // ✅ token 同步
    useEffect(() => {
        if (token) {
            console.log('[RN] sync token -> H5', token)
            syncToken(token)
        }
    }, [token])

    // ✅ theme 同步
    useEffect(() => {
        if (theme) {
            console.log('[RN] sync theme -> H5', theme)
            syncTheme(theme)
        }
    }, [theme])

    return null
}
