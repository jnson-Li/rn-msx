import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'

/** 交易账户 / 资金账户共用，与「显示小额资产」开关一致 */
const WALLET_SHOW_SMALL_ASSETS_KEY = 'wallet_show_small_assets_v1'

function parseStored(raw: string | null): boolean {
    if (raw === '1' || raw === 'true') return true
    if (raw === '0' || raw === 'false') return false
    /** 无记录或未知值：默认开启「显示小额资产」 */
    return true
}

/**
 * 从 AsyncStorage 恢复「显示小额资产」；写入与交易/资金页共享同一 key。
 * 首次安装无记录时为 `true`（默认展示含 (0,1) USDT 小额区间的持仓）。
 */
export default function usePersistedShowSmallAssets(): [boolean, Dispatch<SetStateAction<boolean>>] {
    const [showSmallAssets, setShowSmallAssetsState] = useState(true)

    useEffect(() => {
        let cancelled = false
        AsyncStorage.getItem(WALLET_SHOW_SMALL_ASSETS_KEY)
            .then((raw) => {
                if (!cancelled) setShowSmallAssetsState(parseStored(raw))
            })
            .catch(() => {})
        return () => {
            cancelled = true
        }
    }, [])

    const setShowSmallAssets = useCallback((value: SetStateAction<boolean>) => {
        setShowSmallAssetsState((prev) => {
            const next = typeof value === 'function' ? (value as (p: boolean) => boolean)(prev) : value
            void AsyncStorage.setItem(WALLET_SHOW_SMALL_ASSETS_KEY, next ? '1' : '0')
            return next
        })
    }, [])

    return [showSmallAssets, setShowSmallAssets]
}
