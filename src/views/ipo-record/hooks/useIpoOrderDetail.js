import { useEffect, useState } from 'react'
import { getIpoOrderInfo } from '@/api/ipo'

export function useIpoOrderDetail(route) {
    const orderId = route?.params?.id ?? route?.params?.record?.id
    const [record, setRecord] = useState(route?.params?.record ?? {})
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (!orderId) {
            setLoading(false)
            return undefined
        }

        let cancelled = false
        setLoading(true)

        getIpoOrderInfo({ id: orderId })
            .then((res) => {
                if (cancelled) return
                const code = res?.code ?? res?.extra?.code
                if (code === 0 && res?.data) {
                    setRecord(res.data)
                }
            })
            .catch((err) => {
                console.warn('[useIpoOrderDetail] getIpoOrderInfo failed:', err)
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })

        return () => {
            cancelled = true
        }
    }, [orderId])

    return { record, loading, orderId }
}
