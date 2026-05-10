import React, { useCallback, useEffect, useRef, useState } from 'react'
import ContractDialog, {
    CONTRACT_DIALOG_INITIAL_TAB,
} from '@/views/contract/components/ContractDialog'
import ContractTabsContent from '@/views/contract/components/ContractTabsContent'
import { useDispatch, useSelector } from 'react-redux'
import {
    setCurrentContract,
    setContractUserConfig,
    startPollingContractInfo,
    stopPollingContractInfo,
} from '@/store/slices/contractslices.js'
import { getStockContractDetailBySymbol, getStockContractUserConfig } from '@/api/contract'
import { useIsFocused } from '@react-navigation/native'

export default function ContractPage({ route, navigation }) {
    const currentContract = useSelector((state) => state.contract.currentContract)
    const routeContractInfo = route.params?.contractInfo
    const targetSymbol = route.params?.symbol || routeContractInfo?.symbol
    const bottomCardRef = useRef(null)
    const [contractPickerOpen, setContractPickerOpen] = useState(false)
    const isFocused = useIsFocused()

    const dispatch = useDispatch()

    const fetchUserConfig = useCallback(async () => {
        if (!isFocused) return
        if (!currentContract?.symbol || !currentContract?.type) return

        try {
            const res = await getStockContractUserConfig({
                coType: currentContract.type,
                symbol: String(currentContract.symbol),
            })
            if (res?.data) {
                dispatch(setContractUserConfig(res.data))
            }
        } catch (err) {
            if (err.name !== 'AbortError') {
                console.error('fetchUserConfig error:', err)
            }
        }
    }, [currentContract?.symbol, currentContract?.type, isFocused])

    useEffect(() => {
        fetchUserConfig()
    }, [fetchUserConfig])

    // 注意：不要在页面级手动 connect/disconnect 单例 websocket。
    // 页面切换（合约页 -> 详情页）时，前一个页面的 disconnect 可能会把后一个页面刚建立的连接断掉，导致“详情页订阅不上”。
    // 这里改为完全交给 useTradingData 的 subscribe/unsubscribe 去驱动连接生命周期（需要时才连接，不需要时自动退订）。
    // 数据来源
    // useTradingData()

    const fetchContractDetail = useCallback(
        async (symbol) => {
            if (!symbol) return
            const _fetchedAt = Date.now()
            // console.log('symbol1111111111111111', symbol)
            try {
                const res = await getStockContractDetailBySymbol(symbol)
                dispatch(setCurrentContract({ ...res.data, _fetchedAt }))
                // console.log('setCurrentContract>>>>>>>>>>>>>>', res.data)
            } catch (err) {
                console.log('setCurrentContract>>>>>>>>>>>>>>', err)
            }
        },
        [dispatch],
    )

    // 重点  清空路由参数
    useEffect(() => {
        const unsubscribe = navigation.addListener('blur', () => {
            navigation.setParams({ symbol: undefined, contractInfo: undefined })
        })
        return unsubscribe
    }, [navigation])

    // 重点：只依赖路由参数变化，不依赖 currentContract?.symbol
    // 否则 fetchContractDetail 更新 Redux 后 currentContract.symbol 变化会再次触发本 effect
    useEffect(() => {
        if (!isFocused) return

        const symbol = targetSymbol || currentContract?.symbol || 'BTCUSDT'

        if (routeContractInfo?.symbol && String(routeContractInfo.symbol) === String(symbol)) {
            dispatch(setCurrentContract({ ...routeContractInfo, _fetchedAt: Date.now() }))
            return
        }

        // console.log('initialSymbolRef', symbol, currentContract?.symbol)
        if (symbol) {
            fetchContractDetail(symbol)
        }
    }, [dispatch, fetchContractDetail, routeContractInfo, targetSymbol, isFocused])

    // 实时获取合约持仓信息
    // useEffect(() => {
    //     if (!isFocused) return
    //     dispatch(
    //         startPollingContractInfo({
    //             options: { PageIndex: 1, PageSize: 10000 },
    //         }),
    //     )
    //     return () => {
    //         dispatch(stopPollingContractInfo())
    //     }
    // }, [isFocused])

    return (
        <>
            <ContractTabsContent
                targetSymbol={targetSymbol}
                initialContractInfo={routeContractInfo}
                contractPickerOpen={contractPickerOpen}
                onPressOpen={() => {
                    setContractPickerOpen(true)
                    bottomCardRef.current?.present()
                }}
            />
            <ContractDialog
                ref={bottomCardRef}
                onContractPickerOpenChange={setContractPickerOpen}
                onSelect={(symbol) => {
                    // navigation.navigate('BottomTabs', {
                    //     screen: 'ContractPage',
                    //     params: {
                    //         symbol: symbol,
                    //     },
                    // })
                    navigation.navigate('ContractDetails', { symbol })
                }}
                initialActiveTab={
                    currentContract && currentContract.type == 1
                        ? CONTRACT_DIALOG_INITIAL_TAB.RWA_FUTURES
                        : CONTRACT_DIALOG_INITIAL_TAB.CRYPTO_FUTURES
                }
            />
        </>
    )
}
