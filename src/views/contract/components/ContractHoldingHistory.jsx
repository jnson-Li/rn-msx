import React, {
    useRef,
    useState,
    useEffect,
    useImperativeHandle,
    forwardRef,
    useCallback,
    useMemo,
} from 'react'
import AppText from '@/components/AppText'
import { View, ActivityIndicator, TouchableOpacity, FlatList } from 'react-native'
import Icon from '@/components/Icon'
import { getStockContractHistoryPositions } from '@/api/contract'
import { useToast } from '@/hooks/useToast.jsx'
import { useTranslation } from 'react-i18next'
import { useLoadMore } from '@/hooks/useLoadMore.js'
import { truncateDecimals, formatTimestamp } from '@/utils/utils.js'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import { scale, verticalScale } from '@/utils/size-matters'
import ContractShareDialog from '@/views/contract/components/ContractShareDialog'
import { proportStyles } from '@/styles/proportStyles'

const PositionHistoryItem = ({ item, t, onShare }) => {
    const isLong = item.longFlag === 1
    const isCrossMargin = item.marginMode === 1
    const pnlValue = item.realPnl

    // PnL 格式化和颜色
    const formatPnL = (value) => {
        if (value > 0) return `+${truncateDecimals(Math.abs(value), 2)}`
        if (value < 0) return `-${truncateDecimals(Math.abs(value), 2)}`
        return '0'
    }

    const getPnLColor = (value) => {
        if (value > 0) return 'green'
        if (value < 0) return 'red'
        return 'grey'
    }

    const getFilledAmountText = () => {
        return item.coType === 1
            ? `${item.symbol}.M`
            : item.coType === 2
              ? item.symbol
              : String(item.symbol).replace('USDT', '')
    }

    return (
        <View className="bg-[--color-background-primary50]" style={styles.historyItemContainer}>
            {/* 头部信息 */}
            <View className="flex-row items-center justify-between mb-[10px]">
                <View className="flex-row items-center gap-[8px]">
                    {/* 多空标签 */}
                    <View
                        className={` bg-[${isLong ? '--color-text-up' : '--color-text-down'}] `}
                        style={[proportStyles.pb2, proportStyles.ph4, proportStyles.br4]}
                    >
                        <AppText
                            fontFamily="medium"
                            className="text-[#fff] text-center font-[600]"
                            style={proportStyles.fs12}
                        >
                            {isLong ? t('stonks_open_long') : t('stonks_open_short')}
                        </AppText>
                    </View>

                    {/* 交易对 */}
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text] text-[14px] font-[500]"
                    >
                        {item.coType == 1 ? item?.symbol + 'USDT' : item?.symbol}
                    </AppText>

                    {/* 永续标签 */}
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

                    {/* 保证金模式 */}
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
                        className={`text-[${
                            isLong ? '--color-text-up' : '--color-text-down'
                        }] text-[14px] font-[500]`}
                    >
                        {isCrossMargin
                            ? t('trade_charts_subtitle_riskreward_crossposition')
                            : t('trade_charts_subtitle_riskreward_isoposition')}
                    </AppText> */}
                </View>

                {/* 分享按钮 */}
                {/* <TouchableOpacity
                    hitSlop={50}
                    onPress={() => onShare({ ...item, entrance: 'holdingHistory' })}
                >
                    <Icon size={18} color="--color-text" icon="&#xe606;" />
                </TouchableOpacity> */}
            </View>

            {/* PnL 和成交量 */}
            <View className="flex-row items-center justify-between py-1">
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text-subtle] font-[400]"
                    style={proportStyles.fs12}
                >
                    {t('stonks_close_position_pnl')}
                </AppText>
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text-subtle] font-[400]"
                    style={proportStyles.fs12}
                >
                    {t('stonks_closed_volume')}
                </AppText>
            </View>
            <View className="flex-row items-center justify-between pt-1">
                <AppText
                    fontFamily="medium"
                    useFontForAllLanguages
                    className={`text-[--color-text-${getPnLColor(pnlValue) === 'green' ? 'up' : getPnLColor(pnlValue) === 'red' ? 'down' : 'subtle'}] font-[600]`}
                    style={proportStyles.fs16}
                >
                    {formatPnL(pnlValue)}
                </AppText>
                <AppText
                    fontFamily="medium"
                    useFontForAllLanguages
                    className="text-[--color-text] font-[600]"
                >
                    {item.sellVolTotal + ' ' + getFilledAmountText()}
                </AppText>
            </View>

            {/* 开仓/平仓价格和最大持仓 */}
            <View className="flex-row items-center justify-between pt-2">
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text-subtle] font-[400]"
                    style={proportStyles.fs12}
                >
                    {`${t('stonks_opening_prices')}/${t('stonks_closing_price')}`}
                </AppText>
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text-subtle] font-[400]"
                    style={proportStyles.fs12}
                >
                    {t('stonks_maximum_position_size')}
                </AppText>
            </View>
            <View className="flex-row items-center justify-between pb-2">
                <AppText
                    fontFamily="medium"
                    useFontForAllLanguages
                    className="text-[--color-text] font-[600]"
                >
                    {`${truncateDecimals(item.avgPrice, 2)}/${truncateDecimals(item.closePrice, 2)}`}
                </AppText>
                <AppText
                    fontFamily="medium"
                    useFontForAllLanguages
                    className="text-[--color-text] font-[600]"
                >
                    {item.buyVolTotal}
                </AppText>
            </View>

            {/* 开仓/平仓时间 */}
            <View className="flex-row items-center justify-between py-1">
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text-subtle] font-[400]"
                    style={proportStyles.fs12}
                >
                    {t('stonks_opening_time')}
                </AppText>
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text-subtle] font-[400]"
                    style={proportStyles.fs12}
                >
                    {formatTimestamp(item.ctime, 'YYYY-MM-DD HH:mm:ss')}
                </AppText>
            </View>
            <View className="flex-row items-center justify-between">
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text-subtle] font-[400]"
                    style={proportStyles.fs12}
                >
                    {t('stonks_closing_time')}
                </AppText>
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text-subtle] font-[400]"
                    style={proportStyles.fs12}
                >
                    {formatTimestamp(item.closeTime, 'YYYY-MM-DD HH:mm:ss')}
                </AppText>
            </View>
        </View>
    )
}

function ContractHoldingHistory({ loadingMoreState }, ref) {
    const shareDialogRef = useRef(null)
    const toast = useToast()
    const { t } = useTranslation()
    const [isFirstLoad, setIsFirstLoad] = useState(true)
    const {
        data: positionHistory = [],
        loadMore,
        refreshing,
        onRefresh,
        loadingMore,
    } = useLoadMore(getStockContractHistoryPositions, {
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

    // 分享处理函数
    const handleShare = (shareData) => {
        shareDialogRef.current?.open(shareData)
    }

    const keyExtractor = (item, index) => `${item.id}-${item.ctime}-${index}`

    // 列表空状态组件
    if (!Array.isArray(positionHistory) || positionHistory.length === 0) {
        return <EmptyDataComponent customText={t('common_no_related_data')} showEmpty={true} />
    }

    return (
        <>
            {Array.isArray(positionHistory) &&
                positionHistory.length > 0 &&
                positionHistory.map((item, index) => (
                    <PositionHistoryItem
                        key={keyExtractor(item, index)}
                        item={item}
                        t={t}
                        onShare={handleShare}
                    />
                ))}
            <ContractShareDialog ref={shareDialogRef} />
        </>
    )
}

const styles = {
    historyItemContainer: {
        padding: scale(12),
        borderRadius: scale(16),
        marginBottom: verticalScale(12),
    },
}

export default forwardRef(ContractHoldingHistory)
