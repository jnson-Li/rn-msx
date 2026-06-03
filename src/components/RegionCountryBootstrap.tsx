/**
 * REGION-RWA-FILTER
 * 回退：删除本文件；App.js 去掉 import 与 <RegionCountryBootstrap />；
 * 并还原 app-slice、market.ts、useMarketSceneState 中带 REGION-RWA-FILTER 标记的代码。
 */
import { useCallback, useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch, RootState } from '@/store'
import {
    // setAppSysConfig,
    setHomeBannerConfig,
    setRegionCountryCode,
    setRegionLocationDetail,
    setRegionLocationFetchedAt,
} from '@/store/slices/app-slice'
import { location } from '@/api/ip'
import {
    // getAppSysConfig,
    getHomeBannerConfig,
} from '@/api/sys-config'

/**
 * 应用启动后拉取用户地区，写入 Redux（appFlags 已 persist），
 * 行情/榜单等通过 useMarketSceneState 统一按地区过滤品类配置。
 */

export default function RegionCountryBootstrap() {
    const dispatch = useDispatch<AppDispatch>()
    const language = useSelector((state: RootState) => state.user.language)
    const appStateRef = useRef(AppState.currentState)
    const languageId = language?.id || 'en'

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
            .catch((e) => {
                // 失败时保留 persist 里的上次 regionCountryCode / regionLocationDetail，不清空
                console.error('获取地区失败', e)
            })
    }, [dispatch])

    // const fetchAppSysConfig = useCallback(() => {
    //     getAppSysConfig()
    //         .then((res) => {
    //             const data = res.data
    //             console.log('[ APP_SYS_CONFIG ] >', data)
    //
    //             if (data != null && typeof data === 'object' && !Array.isArray(data)) {
    //                 dispatch(setAppSysConfig(data as Record<string, unknown>))
    //             } else {
    //                 dispatch(setAppSysConfig(undefined))
    //             }
    //         })
    //         .catch(() => {
    //             console.error('fetch app sys config failed')
    //         })
    // }, [dispatch, languageId])

    const fetchHomeBannerConfig = useCallback(() => {
        getHomeBannerConfig()
            .then((res) => {
                const data = res.data
                console.log('[ HOME_BANNER_CONFIG ] >', data)

                if (Array.isArray(data)) {
                    dispatch(setHomeBannerConfig(data as Record<string, unknown>[]))
                } else {
                    dispatch(setHomeBannerConfig(undefined))
                }
            })
            .catch(() => {
                console.error('fetch home banner config failed')
            })
    }, [dispatch])

    useEffect(() => {
        fetchRegion()
        // fetchAppSysConfig()
    }, [fetchRegion])

    useEffect(() => {
        fetchHomeBannerConfig()
    }, [fetchHomeBannerConfig, languageId])

    useEffect(() => {
        const sub = AppState.addEventListener('change', (nextState) => {
            const prevState = appStateRef.current

            if (
                (prevState === 'background' || prevState === 'inactive') &&
                nextState === 'active'
            ) {
                fetchRegion()
                // fetchAppSysConfig()
                fetchHomeBannerConfig()
            }

            appStateRef.current = nextState
        })

        return () => sub.remove()
    }, [fetchHomeBannerConfig, fetchRegion])

    return null
}
