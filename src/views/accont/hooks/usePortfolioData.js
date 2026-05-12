/**
 * usePortfolioData
 *
 * 将原 PortfolioScreen 中的数据获取与轮询逻辑抽离为独立 Hook，
 * 供外层 FlatList 页面直接消费原始数组，自行决定如何渲染列表项。
 *
 * 职责：
 *  - 拉取现货持仓 / 合约持仓
 *  - 按子 Tab 切换轮询目标和频率
 *  - 订阅合约实时行情（供 RWAContract 内 pubSub 消费）
 *  - 暴露 activeSubTab 状态供页面控制子 Tab 切换
 */
import { useState, useCallback, useEffect } from 'react'
import { useIsFocused } from '@react-navigation/native'
import { stockMySpotPos } from '@/api/us-trade'
import { getStockContractPositions } from '@/api/contract'
// import { useTradingData } from '@/hooks/useTradingData' // RWAContract 已移除 pubSub 订阅，不再需要实时行情推送

/**
 * @param {boolean} isActive - 当前主 Tab 是否为持仓 Tab（false 时暂停轮询，节省请求）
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
    /** 子 Tab 索引：0 = 现货，1 = 合约 */
    const [activeSubTab, setActiveSubTab] = useState(0)

    /** 拉取现货持仓，过滤掉 USDT 余额行 */
    const fetchSpotPositions = useCallback(() => {
        stockMySpotPos({ page: 1, pageSize: 100 })
            .then((res) => {
                const items = Array.isArray(res?.data?.items) ? res.data.items : []
                // setSpotPositions(
                //     items.filter((item) => item?.symbol?.toUpperCase() !== 'USDT'),
                // )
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

    /**
     * 页面聚焦时按当前子 Tab 轮询：
     *  现货：每 8s（价格变化慢）
     *  合约：每 4s（标记价格变化快）
     * 子 Tab 切换或页面失焦时自动清除旧定时器。
     */
    useEffect(() => {
        // 页面未聚焦或当前主 Tab 不是持仓 Tab 时暂停轮询
        if (!isFocused || !isActive) return

        const pollFn = activeSubTab === 0 ? fetchSpotPositions : fetchContractPositions
        const interval = activeSubTab === 0 ? 8000 : 4000

        // 立即拉取一次，避免等待第一个定时器周期
        pollFn()
        const timer = setInterval(pollFn, interval)
        return () => clearInterval(timer)
    }, [activeSubTab, isFocused, isActive, fetchSpotPositions, fetchContractPositions])

    // 已移除：RWAContract 不再通过 pubSub 消费实时行情，外层 4s 轮询直接刷新 item prop 即可
    // useTradingData(contractPositions)

    return {
        spotPositions,
        contractPositions,
        activeSubTab,
        setActiveSubTab,
        spotHasFetched,
        contractHasFetched,
    }
}
