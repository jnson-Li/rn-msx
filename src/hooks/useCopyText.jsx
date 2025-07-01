import * as Clipboard from 'expo-clipboard'
import { useEffect, useState, useRef } from 'react'
import { useContext } from 'react'
import { AlertContext } from '@/layout/AlertContext'
const useCopyText = (text) => {
    const { showAlert } = useContext(AlertContext)

    const [isCopied, setIsCopied] = useState(false)
    const closeAlert = () => {
        setIsCopied(false)
    }

    const copyToClipboard = async () => {
        try {
            await Clipboard.setStringAsync(text)
            setIsCopied(true)
            showAlert('复制成功', { type: 'success' })
        } catch (error) {
            console.error('复制失败:', error)
        }
    }

    return {
        copyToClipboard,
        isCopied,
        closeAlert,
    }
}

export default useCopyText
