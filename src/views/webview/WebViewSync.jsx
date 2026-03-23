import { use, useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { syncToken, syncTheme, syncLanguage } from './sync'

export default function WebViewSync() {
    const theme = useSelector((state) => state.user.theme)
    const language = useSelector((state) => state.user.language)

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
