import React, {
    useState,
    useEffect,
    useImperativeHandle,
    forwardRef,
    useCallback,
    useMemo,
} from 'react'
import AppText from '@/components/AppText'
import { View, FlatList, ActivityIndicator } from 'react-native'
import { getStockContractHistoryOrders } from '@/api/contract'
import { useSelector } from 'react-redux'
import { formatTimestamp } from '@/utils/utils.js'
import { useTranslation } from 'react-i18next'
import { useLoadMore } from '@/hooks/useLoadMore.js'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import { scale, verticalScale } from '@/utils/size-matters'
import { proportStyles } from '@/styles/proportStyles'

const HistoryTradeItem = ({ item, t }) => {
    const isOpenPosition = item.openFlag === 1
    const isLong = item.longFlag === 1
    const isCrossMargin = item.marginMode === 1

    const getTagBackgroundColor = () => {
        if (isOpenPosition) {
            return isLong ? '--color-text-up' : '--color-text-down'
        } else {
            return isLong ? '--color-text-down' : '--color-text-up'
        }
    }

    const getActionText = () => {
        const actionType = isOpenPosition ? t('stonks_open') : t('stonks_close')
        const positionType = isLong ? t('stonks_open_long') : t('stonks_open_short')
        return actionType + ' ' + positionType
    }

    const getPnlColor = (value) => {
        if (value > 0) return 'green'
        if (value === 0) return 'grey'
        return 'red'
    }

    const getFilledAmountText = () => {
        return item.coType === 1
            ? `${item.symbol}.M`
            : item.coType === 2
              ? item.symbol
              : String(item.symbol).replace('USDT', '')
    }

    return (
        <View className="bg-[--color-background-primary50]" style={styles.tradeItemContainer}>
            <View className="flex-row items-center gap-[8px] mb-[10px]">
                <View
                    className={`bg-[${getTagBackgroundColor()}] `}
                    style={[proportStyles.pb2, proportStyles.ph4, proportStyles.br4]}
                >
                    <AppText
                        fontFamily="medium"
                        className="text-[#fff] text-center font-[600]"
                        style={proportStyles.fs12}
                    >
                        {getActionText()}
                    </AppText>
                </View>

                <AppText
                    fontFamily="medium"
                    className="text-[--color-text] text-[14px] font-[500]"
                    useFontForAllLanguages
                >
                    {item.coType == 1 ? item?.symbol + 'USDT' : item?.symbol}
                </AppText>

                {/* <AppText fontFamily="medium" className="text-[--color-text] text-[12px] font-[400]">
                    {t('trade_pricelist_subtab_perpetual')}
                </AppText> */}
                <View
                    style={[proportStyles.pv2, proportStyles.ph6, proportStyles.br4]}
                    className="bg-[--color-bg-perpetual-t16]"
                >
                    <AppText
                        fontFamily="medium"
                        useFontForAllLanguages
                        className="text-[--color-text-perpetual] text-center font-[400]"
                        style={proportStyles.fs12}
                    >
                        {t('trade_pricelist_subtab_perpetual')}
                    </AppText>
                </View>
                <View
                    style={[proportStyles.ph6, proportStyles.pv2, proportStyles.br4]}
                    className={`${item.longFlag === 1 ? 'bg-[--color-bg-green-t12]' : 'bg-[--color-bg-orange-t12]'}`}
                >
                    <AppText
                        fontFamily="medium"
                        style={proportStyles.fontSize12}
                        useFontForAllLanguages
                        className={`text-[${item.longFlag === 1 ? '--color-text-up' : '--color-text-down'}] font-[500]`}
                    >
                        {item.marginMode === 1
                            ? t('trade_charts_subtitle_riskreward_crossposition')
                            : t('trade_charts_subtitle_riskreward_isoposition')}
                        {item.leverage + 'X'}
                    </AppText>
                </View>

                {/* <AppText fontFamily="medium"
                    className={`text-[${isLong ? '--color-text-up' : '--color-text-down'}] text-[14px] font-[500]`}
                >
                    {isCrossMargin
                        ? t('trade_charts_subtitle_riskreward_crossposition')
                        : t('trade_charts_subtitle_riskreward_isoposition')}
                    {item.leverage}X
                </AppText> */}
            </View>

            <View className="flex-row items-center justify-between py-1">
                <AppText fontFamily="medium" className="text-[--color-text-weak] font-[400]">
                    {t('stonks_average_fill_price')}
                </AppText>
                <AppText
                    fontFamily="medium"
                    useFontForAllLanguages
                    className="text-[--color-text] font-[600]"
                    style={proportStyles.fs12}
                >
                    {item.avgPrice}
                </AppText>
            </View>

            <View className="flex-row items-center justify-between py-1">
                <AppText fontFamily="medium" className="text-[--color-text-weak] font-[400]">
                    {`${t('commonall_colheader_title_amount')}(${getFilledAmountText()})`}
                </AppText>
                <AppText
                    fontFamily="medium"
                    useFontForAllLanguages
                    className="text-[--color-text] font-[600]"
                    style={proportStyles.fs12}
                >
                    {item.vol}
                </AppText>
            </View>

            <View className="flex-row items-center justify-between py-1">
                <AppText fontFamily="medium" className="text-[--color-text-weak] font-[400]">
                    {t('commonall_column_tab_fees')}
                </AppText>
                <AppText
                    fontFamily="medium"
                    useFontForAllLanguages
                    className="text-[--color-text] font-[600]"
                    style={proportStyles.fs12}
                >
                    {item.realFee}
                </AppText>
            </View>

            <View className="flex-row items-center justify-between py-1">
                <AppText fontFamily="medium" className="text-[--color-text-weak] font-[400]">
                    {t('stonks_realized_pnl')}
                </AppText>
                <AppText
                    fontFamily="medium"
                    useFontForAllLanguages
                    className={`text-[${getPnlColor(item.realPnl) === 'green' ? '--color-text-up' : getPnlColor(item.realPnl) === 'red' ? '--color-text-down' : '--color-text-subtle'}] font-[600]`}
                    style={proportStyles.fs12}
                >
                    {`${item.realPnl} USDT`}
                </AppText>
            </View>

            <View className="flex-row items-center justify-between py-1">
                <AppText fontFamily="medium" className="text-[--color-text-weak] font-[400]">
                    {t('commonall_enterfield_title_type')}
                </AppText>
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text-subtle] font-[600]"
                    style={proportStyles.fs12}
                >
                    {item.orderType === 1 ? t('stonks_limit_order') : t('stonks_market_order')}
                </AppText>
            </View>

            <View className="flex-row items-center justify-between py-1">
                <AppText fontFamily="medium" className="text-[--color-text-weak] font-[400]">
                    {t('commonall_text_title_time')}
                </AppText>
                <AppText
                    fontFamily="medium"
                    useFontForAllLanguages
                    className="text-[--color-text-subtle] font-[600]"
                    style={proportStyles.fs12}
                >
                    {formatTimestamp(item.tradedTime, 'YYYY-MM-DD HH:mm:ss')}
                </AppText>
            </View>

            <View className="flex-row items-center justify-between py-1">
                <AppText fontFamily="medium" className="text-[--color-text-weak] font-[400]">
                    {t('stonks_margin')}
                </AppText>
                <AppText
                    fontFamily="medium"
                    useFontForAllLanguages
                    className="text-[--color-text-subtle] font-[600]"
                    style={proportStyles.fs12}
                >
                    {item.orderMargin}
                </AppText>
            </View>
        </View>
    )
}

function HistoryTrade({ loadingMoreState }, ref) {
    const contract = useSelector((state) => state.contract)
    const { t } = useTranslation()
    const [isFirstLoad, setIsFirstLoad] = useState(true)

    const {
        data: orderList = [],
        loadMore,
        refreshing,
        onRefresh,
        loadingMore,
    } = useLoadMore(getStockContractHistoryOrders, {
        initialPageSize: 10,
        formatter: (res) => res.data?.list,
    })

    // 暴露给父组件的方法
    useImperativeHandle(
        ref,
        () => ({
            loadMore: () => loadMore(),
            refresh: () => Promise.resolve(onRefresh),
        }),
        [loadMore, onRefresh],
    )

    // 处理加载更多状态
    useEffect(() => {
        loadingMoreState(loadingMore)
    }, [loadingMore, loadingMoreState])

    //   // 处理数据为空的状态
    //   useEffect(() => {
    //     handleDataEmpty(isEmpty(orderList))
    //   }, [orderList, handleDataEmpty])

    const keyExtractor = (item, index) => `${item.id}-${item.ctime}-${index}`

    if (!Array.isArray(orderList) || orderList.length === 0)
        return <EmptyDataComponent customText={t('common_no_related_data')} showEmpty={true} />

    return (
        <>
            {Array.isArray(orderList) &&
                orderList.map((item, index) => (
                    <HistoryTradeItem key={keyExtractor(item, index)} item={item} t={t} />
                ))}
        </>
        // <FlatList
        //     data={orderList || []}
        //     renderItem={OrderItem}
        //     keyExtractor={keyExtractor}
        //     onEndReached={handleLoadMore}
        //     showsVerticalScrollIndicator={false}
        //     onEndReachedThreshold={0.1}
        //     ListEmptyComponent={EmptyComponent}
        //     ListFooterComponent={() => {
        //         return loadingMore ? <ActivityIndicator size="small" color="#999" /> : null
        //     }}
        //     nestedScrollEnabled={true}
        // />
    )
}

const styles = {
    tradeItemContainer: {
        padding: scale(12),
        borderRadius: scale(16),
        marginBottom: verticalScale(12),
    },
}

export default forwardRef(HistoryTrade)
