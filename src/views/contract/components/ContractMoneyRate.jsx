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
import { scale, verticalScale } from '@/utils/size-matters'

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
        <View className="bg-[--color-background-primary50]" style={styles.moneyRateItemContainer}>
            <SettingRow
                leftContent={{
                    value: 'USDT',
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
        data: moneyRate = [],
        loadMore,
        refreshing,
        onRefresh,
        loadingMore,
    } = useLoadMore(getUserFundingRateRecords, {
        initialPageSize: 10,
        formatter: (res) => res.data?.list,
        // initialParams: { coType: 1 },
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
    //     handleDataEmpty(isEmpty(moneyRate))
    //   }, [moneyRate, handleDataEmpty])
    // const keyExtractor = (item, index) => `key-${index}`

    if (!Array.isArray(moneyRate) || moneyRate.length === 0)
        return <EmptyDataComponent customText={t('common_no_related_data')} showEmpty={true} />

    return (
        <>
            {Array.isArray(moneyRate) &&
                moneyRate.length > 0 &&
                moneyRate.map((item) => (
                    <MoneyRateItem key={String(item.settleTime)} item={item} t={t} />
                ))}
        </>
    )
}

const styles = {
    moneyRateItemContainer: {
        padding: scale(12),
        borderRadius: scale(16),
        marginTop: verticalScale(12),
    },
}

export default forwardRef(ContractMoneyRate)
