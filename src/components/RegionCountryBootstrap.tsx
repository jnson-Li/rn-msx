/**
 * REGION-RWA-FILTER
 * 回退：删除本文件；App.js 去掉 import 与 <RegionCountryBootstrap />；
 * 并还原 app-slice、market.ts、useMarketSceneState 中带 REGION-RWA-FILTER 标记的代码。
 */
import { useEffect } from 'react'
import { useDispatch } from 'react-redux'
import type { AppDispatch } from '@/store'
import { setRegionCountryCode } from '@/store/slices/app-slice'
import { location } from '@/api/ip'

/**
 * 应用启动后拉取用户地区，写入 Redux（appFlags 已 persist），
 * 行情/榜单等通过 useMarketSceneState 统一按地区过滤品类配置。
 */
export default function RegionCountryBootstrap() {
    const dispatch = useDispatch<AppDispatch>()

    useEffect(() => {
        location()
            .then((res) => {
                dispatch(setRegionCountryCode(res.data?.countryCode))
                console.log('获取地区成功', res.data)
            })
            .catch(() => {
                // 失败时保留 persist 里的上次 regionCountryCode，不清空
                console.error('获取地区失败')
            })
    }, [dispatch])

    return null
}
