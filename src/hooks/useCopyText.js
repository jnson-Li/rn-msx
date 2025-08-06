import * as Clipboard from 'expo-clipboard'
import { useEffect, useState, useRef } from 'react'
import { useContext } from 'react'
import { AlertContext } from '@/layout/AlertContext'
import { useTranslation } from 'react-i18next'

const useCopyText = () => {
    const { showAlert } = useContext(AlertContext)
    const { t } = useTranslation()

    const [isCopied, setIsCopied] = useState(false)
    const closeAlert = () => {
        setIsCopied(false)
    }

    const copyToClipboard = async (text) => {
        try {
            await Clipboard.setStringAsync(text)
            setIsCopied(true)
            showAlert(t('commonall_toast_text_copied'), { type: 'success' })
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
