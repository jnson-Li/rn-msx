import React, {
    useState,
    useEffect,
    useImperativeHandle,
    forwardRef,
    useMemo,
    useCallback,
} from 'react'
import { View } from 'react-native'
import AppText from '@/components/AppText'
import { getUserFundingRateRecords } from '@/api/contract'
import { formatTimestamp } from '@/utils/utils.js'
import { useTranslation } from 'react-i18next'
import { useLoadMore } from '@/hooks/useLoadMore.js'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import { scale, verticalScale } from '@/utils/size-matters'
import { proportStyles } from '@/styles/proportStyles'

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
            <View className="flex-row items-center justify-between py-2">
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text] font-[400]"
                    style={proportStyles.fs16}
                >
                    USDT
                </AppText>
                <AppText
                    fontFamily="medium"
                    useFontForAllLanguages
                    className="text-[--color-text-subtle] font-[400]"
                    style={proportStyles.fs12}
                >
                    {formatTimestamp(item.settleTime, 'YYYY-MM-DD HH:mm:ss')}
                </AppText>
            </View>

            <View className="flex-row items-center justify-between py-2">
                <AppText fontFamily="medium" className="text-[--color-text-weak] font-[400]">
                    {t('trade_chart_function_filter_options_futures')}
                </AppText>
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text] font-[600]"
                    style={proportStyles.fs12}
                >
                    {/* value: `${item.symbol}.M-${item.settleCoin}`, */}
                    {item.symbol.replace(/USDT/g, '') + 'USDT'}
                </AppText>
            </View>

            <View className="flex-row items-center justify-between py-1">
                <AppText fontFamily="medium" className="text-[--color-text-weak] font-[400]">
                    {t('stonks_total_amount')}
                </AppText>
                <AppText
                    fontFamily="medium"
                    useFontForAllLanguages
                    className={`text-[${getAmountColor(item.fundAmt) === 'green' ? '--color-text-up' : '--color-text-down'}] font-[600]`}
                    style={proportStyles.fs12}
                >
                    {formatAmount(item.fundAmt)}
                </AppText>
            </View>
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
