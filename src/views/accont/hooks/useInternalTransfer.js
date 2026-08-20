import { useCallback, useEffect, useState } from 'react'

import { stockMyAcctPos, getUnavailableBalanceInfo } from '@/api/us-trade'

export default function useInternalTransfer({ name, balance } = {}) {
    const [assetInfo, setAssetInfo] = useState(() => ({
        symbol: name,
        balance,
    }))
    const [unavailableDetail, setUnavailableDetail] = useState({})
    const [hasPosition, setHasPosition] = useState(false)

    const refetchAssetInfo = useCallback(
        async ({ shouldCommit = () => true } = {}) => {
            try {
                const res = await stockMyAcctPos({ symbol: '', userId: 1 })

                if (!shouldCommit()) return null

                setHasPosition(Boolean(res?.data?.hasPosition))

                const items = res?.data?.items
                const target = Array.isArray(items)
                    ? items.find((item) => item.symbol === name)
                    : null

                const nextAssetInfo = target
                    ? {
                          symbol: target.symbol,
                          balance: target.balance ?? 0,
                      }
                    : {
                          symbol: name,
                          balance,
                      }
                setAssetInfo(nextAssetInfo)
                if (!target) {
                    return null
                }
                return nextAssetInfo
            } catch (error) {
                console.error('获取内部转账资产信息失败', error)
                return null
            }
        },
        [name, balance],
    )

    const refetchUnavailableDetail = useCallback(
        async ({ shouldCommit = () => true } = {}) => {
            try {
                const res = await getUnavailableBalanceInfo({ symbol: name })

                if (!shouldCommit()) return null

                const nextUnavailableDetail = res.extra?.code === 0 ? res.data || {} : {}
                setUnavailableDetail(nextUnavailableDetail)

                return nextUnavailableDetail
            } catch (error) {
                console.error('获取不可用余额详情失败', error)
                return null
            }
        },
        [name],
    )

    useEffect(() => {
        let ignore = false

        refetchAssetInfo({ shouldCommit: () => !ignore })

        return () => {
            ignore = true
        }
    }, [refetchAssetInfo])

    useEffect(() => {
        let ignore = false

        refetchUnavailableDetail({ shouldCommit: () => !ignore })

        return () => {
            ignore = true
        }
    }, [refetchUnavailableDetail])

    return {
        assetInfo,
        hasPosition,
        refetchAssetInfo,
        refetchUnavailableDetail,
        unavailableDetail,
    }
}
