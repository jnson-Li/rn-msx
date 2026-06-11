import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { TYPE_OPTION_DEFS } from './useCardCouponList'

const COUPON_STATUS_OPTIONS = [
    { key: 'all', labelKey: 'card_center_status_all' },
    { key: 'to_activate', labelKey: 'card_center_filter_status_to_activate' },
    { key: 'activated', labelKey: 'card_center_status_activated' },
    { key: 'expired', labelKey: 'card_center_status_expired' },
]

const RECORD_STATUS_OPTIONS = [
    { key: 'all', labelKey: 'card_center_status_all' },
    { key: 'pending', labelKey: 'card_center_status_pending' },
    { key: 'claimed', labelKey: 'card_center_status_claimed' },
    { key: 'expired', labelKey: 'card_center_status_expired' },
]

export default function useCardCouponFilters({
    typeAllLabelKey = 'card_center_type_all',
    statusFilterVariant = 'coupon',
} = {}) {
    const { t } = useTranslation()
    const [selectedTypeKey, setSelectedTypeKey] = useState('all')
    const [selectedStatusKey, setSelectedStatusKey] = useState('all')
    const [activeSheet, setActiveSheet] = useState(null)

    const typeOptions = useMemo(
        () =>
            TYPE_OPTION_DEFS.map((item) => ({
                key: item.key,
                label: t(item.key === 'all' ? typeAllLabelKey : item.labelKey),
            })),
        [t, typeAllLabelKey],
    )

    const statusOptions = useMemo(() => {
        const optionDefs =
            statusFilterVariant === 'record' ? RECORD_STATUS_OPTIONS : COUPON_STATUS_OPTIONS

        return optionDefs.map((item) => ({
            key: item.key,
            label: t(item.labelKey),
        }))
    }, [t, statusFilterVariant])

    const selectedTypeLabel =
        typeOptions.find((item) => item.key === selectedTypeKey)?.label ?? typeOptions[0].label
    const selectedStatusLabel =
        statusOptions.find((item) => item.key === selectedStatusKey)?.label ??
        statusOptions[0].label

    const sheetOptions = activeSheet === 'type' ? typeOptions : statusOptions
    const sheetSelectedKey = activeSheet === 'type' ? selectedTypeKey : selectedStatusKey

    const handleSheetSelect = (key) => {
        if (activeSheet === 'type') {
            setSelectedTypeKey(key)
            return
        }
        setSelectedStatusKey(key)
    }

    return {
        selectedTypeKey,
        selectedStatusKey,
        activeSheet,
        setActiveSheet,
        typeOptions,
        statusOptions,
        selectedTypeLabel,
        selectedStatusLabel,
        sheetOptions,
        sheetSelectedKey,
        handleSheetSelect,
    }
}
