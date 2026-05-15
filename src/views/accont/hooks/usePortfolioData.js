/**
 * usePortfolioData
 *
 * 将资产页持仓相关的数据拉取与轮询逻辑抽离到统一 Hook。
 * 页面顶部资产快照与当前展示中的列表共用同一轮询节奏，避免估值与列表金额不同步。
 */
import { useState, useCallback, useEffect } from 'react'
import { useIsFocused } from '@react-navigation/native'
import { stockMySpotPos } from '@/api/us-trade'
import { getStockContractPositions } from '@/api/contract'
import { assetSnapshot } from '@/api/accont'

/**
 * @param {boolean} isActive - 当前是否处于资产持仓相关子页；false 时暂停轮询
 */
export function usePortfolioData(isActive = true) {
    const isFocused = useIsFocused()

    /** 现货持仓列表（过滤 USDT 本身） */
    const [spotPositions, setSpotPositions] = useState([])
    /** 合约持仓列表 */
    const [contractPositions, setContractPositions] = useState([])
    /** 是否已完成至少一次现货请求（用于首屏骨架屏） */
    const [spotHasFetched, setSpotHasFetched] = useState(false)
    /** 是否已完成至少一次合约请求 */
    const [contractHasFetched, setContractHasFetched] = useState(false)
    /** 头部总资产/账户分布共用同一份快照，避免和列表刷新节奏不一致 */
    const [assetSnapshotData, setAssetSnapshotData] = useState(null)
    const [assetSnapshotHasFetched, setAssetSnapshotHasFetched] = useState(false)
    const [activeSubTab, setActiveSubTab] = useState(0)

    /** 拉取现货持仓，过滤掉 USDT 余额行 */
    const fetchSpotPositions = useCallback(() => {
        stockMySpotPos({ page: 1, pageSize: 100 })
            .then((res) => {
                const items = Array.isArray(res?.data?.items) ? res.data.items : []
                setSpotPositions(
                    [...items].sort((a, b) =>
                        a.symbol === 'USDT' ? -1 : b.symbol === 'USDT' ? 1 : 0,
                    ),
                )
            })
            .catch((err) => console.log('[usePortfolioData] fetchSpot error:', err))
            .finally(() => setSpotHasFetched(true))
    }, [])

    /** 拉取合约持仓 */
    const fetchContractPositions = useCallback(() => {
        getStockContractPositions({ page: 1, pageSize: 100 })
            .then((res) => {
                setContractPositions(res?.data?.posList || [])
            })
            .catch((err) => console.log('[usePortfolioData] fetchContract error:', err))
            .finally(() => setContractHasFetched(true))
    }, [])

    /** 快照跟随当前子 Tab 的轮询节奏刷新 */
    const fetchAssetSnapshot = useCallback(() => {
        assetSnapshot()
            .then((res) => {
                setAssetSnapshotData(res?.data || null)
            })
            .catch((err) => console.log('[usePortfolioData] fetchAssetSnapshot error:', err))
            .finally(() => setAssetSnapshotHasFetched(true))
    }, [])

    useEffect(() => {
        // 页面未聚焦或当前主 Tab 不是持仓 Tab 时暂停轮询
        if (!isFocused || !isActive) return

        const fetchPositions = activeSubTab === 0 ? fetchSpotPositions : fetchContractPositions
        const interval = activeSubTab === 0 ? 4000 : 8000
        const pollFn = () => {
            fetchPositions()
            fetchAssetSnapshot()
        }

        pollFn()
        const timer = setInterval(pollFn, interval)
        return () => clearInterval(timer)
    }, [
        activeSubTab,
        isFocused,
        isActive,
        fetchSpotPositions,
        fetchContractPositions,
        fetchAssetSnapshot,
    ])

    return {
        spotPositions,
        contractPositions,
        activeSubTab,
        setActiveSubTab,
        spotHasFetched,
        contractHasFetched,
        assetSnapshotData,
        assetSnapshotHasFetched,
    }
}
