import React, {
    useRef,
    useState,
    useEffect,
    useImperativeHandle,
    forwardRef,
    useCallback,
    useMemo,
} from 'react'
import { View, Text, ActivityIndicator, TouchableOpacity, FlatList } from 'react-native'
import SettingRow from '@/components/SettingRow'
import Icon from '@/components/Icon'
import { getStockContractHistoryPositions } from '@/api/contract'
import { useToast } from '@/hooks/useToast.jsx'
import { useTranslation } from 'react-i18next'
import { useLoadMore } from '@/hooks/useLoadMore.js'
import { truncateDecimals, formatTimestamp } from '@/utils/utils.js'
import EmptyDataComponent from '@/components/EmptyDataComponent'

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
        <View className="bg-[--color-background-primary50] p-[12px] rounded-[16px] mb-3">
            {/* 头部信息 */}
            <View className="flex-row items-center justify-between mb-[10px]">
                <View className="flex-row items-center gap-[8px]">
                    {/* 多空标签 */}
                    <View
                        className={`pb-[2px] pt-[1px] px-[4px] bg-[${
                            isLong ? '--color-text-up' : '--color-text-down'
                        }] rounded-[4px]`}
                    >
                        <Text className="text-[#fff] text-center text-[12px] font-[600]">
                            {isLong ? t('stonks_open_long') : t('stonks_open_short')}
                        </Text>
                    </View>

                    {/* 交易对 */}
                    <Text className="text-[--color-text] text-[14px] font-[500]">
                        {item.coType == 1 ? item?.symbol + '.M-USD' : item?.symbol}
                    </Text>

                    {/* 永续标签 */}
                    <Text className="text-[--color-text] text-[12px] font-[400]">
                        {t('commonall_filter_dropdown_perpetual')}
                    </Text>

                    {/* 保证金模式 */}
                    <Text
                        className={`text-[${
                            isLong ? '--color-text-up' : '--color-text-down'
                        }] text-[14px] font-[500]`}
                    >
                        {isCrossMargin
                            ? t('trade_charts_subtitle_riskreward_crossposition')
                            : t('trade_charts_subtitle_riskreward_isoposition')}
                    </Text>
                </View>

                {/* 分享按钮 */}
                <TouchableOpacity
                    hitSlop={50}
                    onPress={() => onShare({ ...item, entrance: 'holdingHistory' })}
                >
                    <Icon size={18} color="--color-text" icon="&#xe606;" />
                </TouchableOpacity>
            </View>

            {/* PnL 和成交量 */}
            <SettingRow
                leftContent={{
                    value: t('stonks_close_position_pnl'),
                    color: 'grey',
                    size: 'sm',
                }}
                rightContent={{
                    value: t('stonks_closed_volume'),
                    color: 'grey',
                    size: 'sm',
                }}
                className="py-1"
            />
            <SettingRow
                leftContent={{
                    value: formatPnL(pnlValue),
                    color: getPnLColor(pnlValue),
                    fontSize: 'lg',
                    weight: 'bold',
                }}
                rightContent={{
                    value: item.sellVolTotal + ' ' + getFilledAmountText(),
                    color: 'black',
                    weight: 'bold',
                }}
                className="pt-1"
            />

            {/* 开仓/平仓价格和最大持仓 */}
            <SettingRow
                leftContent={{
                    value: `${t('stonks_opening_prices')}/${t('stonks_closing_price')}`,
                    color: 'grey',
                    size: 'sm',
                }}
                rightContent={{
                    value: t('stonks_maximum_position_size'),
                    color: 'grey',
                    size: 'sm',
                }}
                className="pt-2"
            />
            <SettingRow
                leftContent={{
                    value: `${truncateDecimals(item.avgPrice, 2)}/${truncateDecimals(item.closePrice, 2)}`,
                    weight: 'bold',
                }}
                rightContent={{
                    value: item.buyVolTotal,
                    weight: 'bold',
                }}
                className="pb-2"
            />

            {/* 开仓/平仓时间 */}
            <SettingRow
                leftContent={{
                    value: t('stonks_opening_time'),
                    color: 'grey',
                    size: 'sm',
                }}
                rightContent={{
                    value: formatTimestamp(item.ctime, 'YYYY-MM-DD HH:mm:ss'),
                    color: 'grey',
                    size: 'sm',
                }}
                className="py-1"
            />
            <SettingRow
                leftContent={{
                    value: t('stonks_closing_time'),
                    color: 'grey',
                    size: 'sm',
                }}
                rightContent={{
                    value: formatTimestamp(item.closeTime, 'YYYY-MM-DD HH:mm:ss'),
                    color: 'grey',
                    size: 'sm',
                }}
            />
        </View>
    )
}

function ContractHoldingHistory({ loadingMoreState, handleDataEmpty, shareDialogRef }, ref) {
    const toast = useToast()
    const { t } = useTranslation()
    const [isFirstLoad, setIsFirstLoad] = useState(true)
    const {
        data: positionHistory,
        loadMore,
        refreshing,
        onRefresh,
        loadingMore,
    } = useLoadMore(getStockContractHistoryPositions, {
        initialPageSize: 10,
        formatter: (res) => res.data?.list,
    })

    //   // 暴露给父组件的方法
    //   useImperativeHandle(ref, () => ({
    //     loadMore: () => loadMore(),
    //     refresh: () => Promise.resolve(onRefresh),
    //   }), [loadMore, onRefresh])

    //   // 处理加载更多状态
    //   useEffect(() => {
    //     loadingMoreState(loadingMore)
    //   }, [loadingMore, loadingMoreState])

    //   // 处理数据为空的状态
    //   useEffect(() => {
    //     handleDataEmpty(isEmpty(positionHistory))
    //   }, [positionHistory, handleDataEmpty])

    // 分享处理函数
    const handleShare = (shareData) => {
        shareDialogRef.current?.open(shareData)
    }

    // 渲染单个列表项
    const renderItem = ({ item }) => <PositionHistoryItem item={item} t={t} onShare={handleShare} />

    const keyExtractor = (item, index) => `${item.id}-${item.ctime}-${index}`

    // 加载更多处理
    const handleLoadMore = useCallback(() => {
        if (isFirstLoad) {
            setIsFirstLoad(false)
            return
        }

        if (!loadingMore) {
            loadMore()
        }
    }, [loadMore, loadingMore, isFirstLoad])

    // 下拉刷新处理
    const handleRefresh = () => {
        onRefresh()
    }

    const EmptyComponent = useMemo(() => <EmptyDataComponent showEmpty={true} />, [t])

    return (
        <FlatList
            data={positionHistory || []}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.1}
            //   refreshing={refreshing}
            //   onRefresh={handleRefresh}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={EmptyComponent}
            ListFooterComponent={() => {
                return loadingMore ? <ActivityIndicator size="small" color="#999" /> : null
            }}
            nestedScrollEnabled={true}
        />
    )
}

export default forwardRef(ContractHoldingHistory)
