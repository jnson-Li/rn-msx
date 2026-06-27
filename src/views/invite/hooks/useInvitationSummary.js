import { useCallback, useEffect, useState } from 'react'
import { getInvitationData } from '@/api/invite'
import { formatDecimalTrim, formatNumberWithCommasFixed2 } from '@/utils/utils'

const displayValue = (value) => {
    if (value === null || value === undefined || value === '') return '--'
    return String(value)
}

const formatRate = (value) => {
    const formatted = formatDecimalTrim(value, 2, '--')
    return formatted === '--' ? '--' : `${formatted}%`
}

const formatRebateAmount = (value) => {
    if (value !== null && value !== undefined && value !== '' && Number(value) === 0) {
        return '0'
    }
    const formatted = formatNumberWithCommasFixed2(value, '--', 2)
    return formatted === '--' ? '--' : formatted
}

export const useInvitationSummary = (isAgentUser) => {
    const [summary, setSummary] = useState(null)
    const [loading, setLoading] = useState(false)

    const fetchSummary = useCallback(async () => {
        if (isAgentUser) return

        try {
            setLoading(true)
            const res = await getInvitationData()
            if (res?.extra?.code === 0 && res?.data) {
                setSummary(res.data)
            }
        } catch (error) {
            console.error('获取邀请汇总数据失败:', error)
        } finally {
            setLoading(false)
        }
    }, [isAgentUser])

    useEffect(() => {
        fetchSummary()
    }, [fetchSummary])

    return {
        loading,
        rebateRate: formatRate(summary?.spot_rebate_ratio),
        totalRebate: formatRebateAmount(summary?.total_rebate),
        yesterdayRebate: formatRebateAmount(summary?.yesterday_rebate),
        directInviteCount: displayValue(summary?.direct_count),
        refetch: fetchSummary,
    }
}
