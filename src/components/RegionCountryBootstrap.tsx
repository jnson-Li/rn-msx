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
    setTradeDefaultSymbolsByMode,
} from '@/store/slices/app-slice'
import type { TradeDefaultSymbolsByMode } from '@/store/slices/app-slice'
import { location } from '@/api/ip'
import {
    // getAppSysConfig,
    getHomeBannerConfig,
} from '@/api/sys-config'
import { getMarketList } from '@/api/market-home'
import {
    CRYPTO_SPOT_FIXED_SYMBOL,
    TRADE_MODES,
    normalizeTradeModeSymbol,
} from '@/features/trade/shared/constants/tradeModes'

/**
 * 应用启动后拉取用户地区，写入 Redux（appFlags 已 persist），
 * 行情/榜单等通过 useMarketSceneState 统一按地区过滤品类配置。
 */

export default function RegionCountryBootstrap() {
    const dispatch = useDispatch<AppDispatch>()
    const language = useSelector((state: RootState) => state.user.language)
    const tradeDefaultSymbolsByMode = useSelector(
        (state: RootState) => state.appFlags.tradeDefaultSymbolsByMode,
    )
    const appStateRef = useRef(AppState.currentState)
    const tradeDefaultSymbolsRef = useRef(tradeDefaultSymbolsByMode)
    const languageId = language?.id || 'en'

    useEffect(() => {
        tradeDefaultSymbolsRef.current = tradeDefaultSymbolsByMode
    }, [tradeDefaultSymbolsByMode])

    const fetchRegion = useCallback(() => {
        location()
            .then((res) => {
                const data = res.data
                dispatch(setRegionCountryCode(data?.countryCode))

                if (data != null && typeof data === 'object' && !Array.isArray(data)) {
                    dispatch(setRegionLocationDetail(data as Record<string, unknown>))
                } else {
                    dispatch(setRegionLocationDetail(undefined))
                }
                dispatch(setRegionLocationFetchedAt(Date.now()))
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

    const getMissingTradeModeConfigs = useCallback(
        (symbolsByMode: TradeDefaultSymbolsByMode = {}) => {
            return TRADE_MODES.filter((modeConfig) => {
                const cachedSymbol = normalizeTradeModeSymbol(
                    modeConfig.key,
                    symbolsByMode?.[modeConfig.key],
                )

                if (!cachedSymbol) return true

                // 数字货币现货固定默认 MSX；旧缓存若是列表第一项则重新写入
                if (modeConfig.key === 'cryptoSpot') {
                    return cachedSymbol.toUpperCase() !== CRYPTO_SPOT_FIXED_SYMBOL
                }

                return false
            })
        },
        [],
    )

    const fetchTradeDefaultSymbols = useCallback(() => {
        const cachedSymbolsByMode = tradeDefaultSymbolsRef.current || {}
        const missingModeConfigs = getMissingTradeModeConfigs(cachedSymbolsByMode)

        if (missingModeConfigs.length <= 0) {
            return
        }

        Promise.allSettled(
            missingModeConfigs.map(async (modeConfig) => {
                // 数字货币现货默认取 MSX，不取行情列表第一项
                if (modeConfig.key === 'cryptoSpot') {
                    return [
                        modeConfig.key,
                        normalizeTradeModeSymbol(modeConfig.key, CRYPTO_SPOT_FIXED_SYMBOL),
                    ] as const
                }

                const response = await getMarketList({
                    scene: 'market',
                    tab: modeConfig.marketListTab,
                    category: modeConfig.marketCategory,
                })
                const symbol = normalizeTradeModeSymbol(
                    modeConfig.key,
                    response?.data?.list?.[0]?.symbol,
                )

                return [modeConfig.key, symbol] as const
            }),
        )
            .then((results) => {
                const nextSymbolsByMode = results.reduce<Record<string, string>>((acc, result) => {
                    if (result.status !== 'fulfilled') return acc

                    const [mode, symbol] = result.value
                    if (!symbol) return acc

                    acc[mode] = symbol
                    return acc
                }, {})

                if (Object.keys(nextSymbolsByMode).length <= 0) return

                dispatch(setTradeDefaultSymbolsByMode(nextSymbolsByMode))
            })
            .catch((error) => {
                console.error('fetch trade default symbols failed', error)
            })
    }, [dispatch, getMissingTradeModeConfigs])

    useEffect(() => {
        fetchRegion()
        fetchTradeDefaultSymbols()
        // fetchAppSysConfig()
    }, [fetchRegion, fetchTradeDefaultSymbols])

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
                fetchTradeDefaultSymbols()
                // fetchAppSysConfig()
                fetchHomeBannerConfig()
            }

            appStateRef.current = nextState
        })

        return () => sub.remove()
    }, [fetchHomeBannerConfig, fetchRegion, fetchTradeDefaultSymbols])

    return null
}
