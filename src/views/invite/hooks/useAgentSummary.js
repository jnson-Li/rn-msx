import { useCallback, useEffect, useState } from 'react'
import { getAgentSummary } from '@/api/invite'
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
    const formatted = formatNumberWithCommasFixed2(value, '--', 2)
    return formatted === '--' ? '--' : `${formatted}`
}

export const useAgentSummary = (isAgentUser) => {
    const [agentSummary, setAgentSummary] = useState(null)
    const [loading, setLoading] = useState(false)

    const fetchAgentSummary = useCallback(async () => {
        if (!isAgentUser) return

        try {
            setLoading(true)
            const res = await getAgentSummary()
            if (res?.extra?.code === 0 && res?.data) {
                setAgentSummary(res.data)
            }
        } catch (error) {
            console.error('获取代理汇总数据失败:', error)
        } finally {
            setLoading(false)
        }
    }, [isAgentUser])

    useEffect(() => {
        fetchAgentSummary()
    }, [fetchAgentSummary])

    return {
        loading,
        spotRate: formatRate(agentSummary?.spot_rebate_ratio),
        contractRate: formatRate(agentSummary?.contract_rebate_ratio),
        totalRebate: formatRebateAmount(agentSummary?.total_rebate),
        yesterdayRebate: '--',
        directInviteCount: displayValue(agentSummary?.invited_count),
        teamCount: '--',
        refetch: fetchAgentSummary,
    }
}
