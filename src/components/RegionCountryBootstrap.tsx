/**
 * REGION-RWA-FILTER
 * 回退：删除本文件；App.js 去掉 import 与 <RegionCountryBootstrap />；
 * 并还原 app-slice、market.ts、useMarketSceneState 中带 REGION-RWA-FILTER 标记的代码。
 */
import { useCallback, useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import { useDispatch } from 'react-redux'
import type { AppDispatch } from '@/store'
import {
    setRegionCountryCode,
    setRegionLocationDetail,
    setRegionLocationFetchedAt,
} from '@/store/slices/app-slice'
import { location } from '@/api/ip'

/**
 * 应用启动后拉取用户地区，写入 Redux（appFlags 已 persist），
 * 行情/榜单等通过 useMarketSceneState 统一按地区过滤品类配置。
 */

export default function RegionCountryBootstrap() {
    const dispatch = useDispatch<AppDispatch>()
    const appStateRef = useRef(AppState.currentState)

    const fetchRegion = useCallback(() => {
        location()
            .then((res) => {
                const data = res.data
                console.log('[ REGION ] >', data)
                dispatch(setRegionCountryCode(data?.countryCode))

                if (data != null && typeof data === 'object' && !Array.isArray(data)) {
                    dispatch(setRegionLocationDetail(data as Record<string, unknown>))
                } else {
                    dispatch(setRegionLocationDetail(undefined))
                }
                dispatch(setRegionLocationFetchedAt(Date.now()))

                console.log('获取地区成功', data)
            })
            .catch(() => {
                // 失败时保留 persist 里的上次 regionCountryCode / regionLocationDetail，不清空
                console.error('获取地区失败')
            })
    }, [dispatch])

    useEffect(() => {
        fetchRegion()
    }, [fetchRegion])

    useEffect(() => {
        const sub = AppState.addEventListener('change', (nextState) => {
            const prevState = appStateRef.current

            if (
                (prevState === 'background' || prevState === 'inactive') &&
                nextState === 'active'
            ) {
                fetchRegion()
            }

            appStateRef.current = nextState
        })

        return () => sub.remove()
    }, [fetchRegion])

    return null
}
