import React, {
    useState,
    useEffect,
    useImperativeHandle,
    forwardRef,
    useMemo,
    useCallback,
} from 'react'
import { View, Text, FlatList, ActivityIndicator } from 'react-native'
import SettingRow from '@/components/SettingRow'
import { getUserFundingRateRecords } from '@/api/contract'
import { formatTimestamp } from '@/utils/utils.js'
import { useTranslation } from 'react-i18next'
import { useLoadMore } from '@/hooks/useLoadMore.js'
import EmptyDataComponent from '@/components/EmptyDataComponent'

const MoneyRateItem = ({ item, t }) => {
    const formatAmount = (amount) => {
        const numAmount = Number(amount)
        if (numAmount > 0) return `+${amount}`
        return amount
    }

    const getAmountColor = (amount) => {
        const numAmount = Number(amount)
        return numAmount > 0 ? 'green' : 'red'
    }

    return (
        <View className="bg-[--color-background-primary50] p-[12px] rounded-[16px] mt-[12px]">
            <SettingRow
                leftContent={{
                    value: 'USD',
                    color: 'black',
                    size: 'lg',
                }}
                rightContent={{
                    value: formatTimestamp(item.settleTime, 'YYYY-MM-DD HH:mm:ss'),
                    size: 'sm',
                    color: 'grey',
                }}
                className="py-2"
            />

            <SettingRow
                leftContent={{
                    value: t('trade_chart_function_filter_options_futures'),
                    color: 'weak',
                }}
                rightContent={{
                    // value: `${item.symbol}.M-${item.settleCoin}`,
                    value: item.symbol,
                    size: 'sm',
                    weight: 'bold',
                }}
                className="py-2"
            />

            <SettingRow
                leftContent={{
                    value: t('stonks_total_amount'),
                    color: 'weak',
                }}
                rightContent={{
                    value: formatAmount(item.fundAmt),
                    size: 'sm',
                    weight: 'bold',
                    color: getAmountColor(item.fundAmt),
                }}
                className="py-1"
            />
        </View>
    )
}

function ContractMoneyRate({ loadingMoreState, handleDataEmpty }, ref) {
    const { t } = useTranslation()
    const [isFirstLoad, setIsFirstLoad] = useState(true)
    const {
        data: moneyRate,
        loadMore,
        refreshing,
        onRefresh,
        loadingMore,
    } = useLoadMore(getUserFundingRateRecords, {
        initialPageSize: 10,
        formatter: (res) => res.data?.list,
        // initialParams: { coType: 1 },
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
    //     handleDataEmpty(isEmpty(moneyRate))
    //   }, [moneyRate, handleDataEmpty])

    const renderItem = ({ item }) => <MoneyRateItem item={item} t={t} />

    const keyExtractor = (item, index) => `${item.id}-${item.ctime}-${index}`

    // 处理加载更多
    const handleLoadMore = useCallback(() => {
        if (isFirstLoad) {
            setIsFirstLoad(false)
            return
        }

        if (!loadingMore) {
            loadMore()
        }
    }, [loadMore, loadingMore, isFirstLoad])

    const EmptyComponent = useMemo(() => <EmptyDataComponent showEmpty={true} />, [t])

    return (
        <FlatList
            data={moneyRate || []}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            onEndReached={handleLoadMore}
            showsVerticalScrollIndicator={false}
            onEndReachedThreshold={0.1}
            ListEmptyComponent={EmptyComponent}
            ListFooterComponent={() => {
                return loadingMore ? <ActivityIndicator size="small" color="#999" /> : null
            }}
            nestedScrollEnabled={true}
        />
    )
}

export default forwardRef(ContractMoneyRate)
