import { useEffect } from 'react'
import { useToast } from '@/hooks/useToast.jsx'
import {
    consumeAppliedUpdateMarker,
    formatUpdateDisplayLabel,
    shouldShowEasUpdateIndicator,
} from '@/utils/easUpdate'

export default function EasUpdateBootstrap() {
    const toast = useToast()

    useEffect(() => {
        if (!shouldShowEasUpdateIndicator) return

        let disposed = false

        const checkAppliedUpdate = async () => {
            try {
                const result = await consumeAppliedUpdateMarker()

                if (disposed || !result?.applied) return

                const label = formatUpdateDisplayLabel(result.currentInfo)
                console.log('[EAS Update] applied:', result)

                toast.show({
                    message: `热更新已生效 ${label}`,
                    type: 'success',
                    position: 'top',
                    duration: 3500,
                    bgColor: 'success',
                    textColor: 'white',
                })
            } catch (error) {
                console.error('[EAS Update] launch check failed:', error)
            }
        }

        checkAppliedUpdate()

        return () => {
            disposed = true
        }
    }, [toast])

    return null
}
