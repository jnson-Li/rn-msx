import React from 'react'
import { View, FlatList, RefreshControl, StyleSheet } from 'react-native'
import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector, useDispatch } from 'react-redux'
import { setMyAcctPosList } from '@/store/slices/dealslices'
import { stockMySpotPos } from '@/api/us-trade'
import { RWA_SPOT_STOCK_TYPE } from '@/features/trade/shared/constants/tradeModes'
import { emitter } from '@/utils/bus.js'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import AppText from '@/components/AppText'
import { proportStyles } from '@/styles/proportStyles'
import { proportionalVerticalScale } from '@/utils/size-matters'
import { RWAStock } from '@/views/accont/components/PortfolioScreen'
import UnrealizedPnlExplainModal from '@/views/accont/components/UnrealizedPnlExplainModal'
import CostPriceExplainModal from '@/views/accont/components/CostPriceExplainModal'

const formatDisplaySymbol = (symbol) => {
    const raw = String(symbol || '').trim()
    if (!raw) return '--'
    if (raw === 'USDT' || raw === 'USD') return raw
    if (raw.endsWith('.M')) return raw
    if (/USDT$/i.test(raw) || /USD$/i.test(raw) || raw.includes('/')) return raw
    return `${raw}.M`
}

const CurrentHoldings = ({ shareDialogRef }) => {
    const { t } = useTranslation()
    const [loading, setLoading] = useState(false)
    const dispatch = useDispatch()
    const { myAcctPosList } = useSelector((state) => state.deal)
    const [dataList, setDataList] = useState(myAcctPosList)
    const [unrealizedPnlExplainOpen, setUnrealizedPnlExplainOpen] = useState(false)
    const [costPriceExplainOpen, setCostPriceExplainOpen] = useState(false)
    const openUnrealizedPnlExplain = useCallback(() => setUnrealizedPnlExplainOpen(true), [])
    const openCostPriceExplain = useCallback(() => setCostPriceExplainOpen(true), [])

    const sortedDataList = useMemo(() => {
        const list = dataList || []
        const usdt = []
        const usd = []
        const rest = []
        for (const item of list) {
            if (item?.symbol === 'USDT') usdt.push(item)
            else if (item?.symbol === 'USD') usd.push(item)
            else rest.push(item)
        }
        return [...usdt, ...usd, ...rest]
    }, [dataList])

    const openShareModal = useCallback(
        (item) => {
            const isUsd = item?.symbol === 'USDT' || item?.symbol === 'USD'
            const tokenKey = isUsd
                ? String(item?.symbol || 'USDT')
                : formatDisplaySymbol(item?.symbol)
            const sharePayload = {
                tokenKey,
                pnlRatio: isUsd ? '0' : String(item?.pnlRatio ?? '0'),
                pnlAmt: isUsd ? '0' : String(item?.pnlAmt ?? '0'),
                balance: String(item?.balance ?? '0'),
                price: isUsd ? '1.00' : String(item?.price ?? '0'),
                costPrice: isUsd ? '1.00' : String(item?.costPrice ?? '0'),
                pricePrecision: item?.pricePrecision || 2,
                amtTotal: String(item?.amtTotal ?? item?.balance ?? '0'),
            }

            shareDialogRef?.current?.open?.(sharePayload)
        },
        [shareDialogRef],
    )

    // 下单成功时 Transaction 先 emit DEALS_DONE（触发这里）再拉一次自己的持仓，
    // 同一 tick 会打出两条一模一样的请求；这里只放一条，避免 loading 被反复置位
    const inFlightRef = useRef(false)

    const getStockMyAcctPos = useCallback(async () => {
        if (inFlightRef.current) return
        inFlightRef.current = true
        setLoading(true)
        try {
            const res = await stockMySpotPos({
                symbol: '',
                userId: 1,
                stockType: RWA_SPOT_STOCK_TYPE,
            })
            if (res?.extra?.code === 0) {
                dispatch(setMyAcctPosList(res.data?.items ?? []))
            }
        } catch (error) {
            console.warn('[CurrentHoldings] getStockMyAcctPos error:', error)
        } finally {
            inFlightRef.current = false
            setLoading(false)
        }
    }, [dispatch])

    useEffect(() => {
        setDataList(myAcctPosList || [])
    }, [myAcctPosList])

    useEffect(() => {
        // RWA 资产按 stockType=1 拉，不能复用数字货币写入的列表
        getStockMyAcctPos()
        emitter.on('DEALS_DONE', getStockMyAcctPos)
        return () => emitter.off('DEALS_DONE', getStockMyAcctPos)
    }, [getStockMyAcctPos])

    return (
        <View style={[proportStyles.ph16, proportStyles.pb32]}>
            <UnrealizedPnlExplainModal
                visible={unrealizedPnlExplainOpen}
                onClose={() => setUnrealizedPnlExplainOpen(false)}
                variant="spot"
            />
            <CostPriceExplainModal
                visible={costPriceExplainOpen}
                onClose={() => setCostPriceExplainOpen(false)}
            />
            <FlatList
                data={sortedDataList}
                scrollEnabled={false}
                contentContainerStyle={
                    !loading && sortedDataList.length === 0 ? styles.emptyListContent : undefined
                }
                renderItem={({ item, index }) => (
                    <RWAStock
                        item={item}
                        source={'spot'}
                        isLast={index === sortedDataList.length - 1}
                        onSharePress={() => openShareModal(item)}
                        onUnrealizedPnlLabelPress={openUnrealizedPnlExplain}
                        onCostPriceLabelPress={openCostPriceExplain}
                    />
                )}
                ListEmptyComponent={
                    <View
                        style={styles.emptyStateWrap}
                        className="flex-col items-center justify-center"
                    >
                        <NoDataIcon size={108} fill={''} />
                        <AppText
                            className="text-[12px] font-[400] text-center text-[--color-text] mt-[20px]"
                            style={proportStyles.fs13}
                            fontFamily="regular"
                        >
                            {t('stonks_no_assets')}
                        </AppText>
                    </View>
                }
                keyExtractor={(item, index) => index.toString()}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        tintColor="#d9d9d9"
                        refreshing={loading}
                        onRefresh={() => {
                            getStockMyAcctPos()
                        }}
                    />
                }
            />
        </View>
    )
}

const styles = StyleSheet.create({
    emptyStateWrap: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyListContent: {
        flexGrow: 1,
        justifyContent: 'center',
        minHeight: proportionalVerticalScale(260),
    },
})

export default CurrentHoldings
