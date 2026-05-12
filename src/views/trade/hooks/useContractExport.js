import { useState, useCallback } from 'react'
import { contractTradeHistoryExport } from '@/api/contract'
import { useToast } from '@/hooks/useToast.jsx'
import { useTranslation } from 'react-i18next'
import { toBase64, shareXlsxFile, extractRawData } from '../utils/exportUtils'

const DEFAULT_LANG = 'zh'
const normalizeExportLang = (lang) => (lang === 'en' ? 'en' : 'zh')
const getExportFileName = (lang) =>
    `${lang === 'zh' ? '合约历史成交' : 'ContractTradeHistory'}.xlsx`

export const useContractExport = () => {
    const { t } = useTranslation()
    const toast = useToast()
    const [downloadLang, setDownloadLang] = useState(DEFAULT_LANG)
    const [downloading, setDownloading] = useState(false)

    const handleDownload = useCallback(
        async (onSuccess) => {
            if (downloading) return
            setDownloading(true)
            try {
                const lang = normalizeExportLang(downloadLang)
                const res = await contractTradeHistoryExport({ lang })
                const rawData = extractRawData(res, t('stonks_history_download_failed'))
                const base64 = await toBase64(rawData)
                if (!base64) throw new Error('empty-file')
                await shareXlsxFile(base64, getExportFileName(lang), t('stonks_history_download_btn'))
                toast.show({ message: t('stonks_history_download_success'), type: 'success' })
                onSuccess?.()
            } catch (error) {
                console.error('[ 合约历史成交下载错误 ] >', error)
                toast.show({
                    message: error?.message || t('stonks_history_download_failed'),
                    type: 'error',
                })
            } finally {
                setDownloading(false)
            }
        },
        [downloadLang, downloading, t, toast],
    )

    return { downloadLang, setDownloadLang, downloading, handleDownload }
}
