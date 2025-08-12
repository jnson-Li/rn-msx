import React, { useState, useEffect, useImperativeHandle, forwardRef } from 'react'
import { View } from 'react-native'
import SettingRow from '@/components/SettingRow'
import { getUserFundingRateRecords } from '@/api/contract'
import { formatTimestamp } from '@/utils/utils.js'
import { useTranslation } from 'react-i18next'
import { useLoadMore } from '@/hooks/useLoadMore.js'
import { isEmpty } from '@/views/contract/utils/index.js'
function ContractMoneyRate({ loadingMoreState, handleDataEmpty }, ref) {
    const { t } = useTranslation()
    const {
        data: moneyRate,
        loadMore,
        refreshing,
        onRefresh,
        loadingMore,
    } = useLoadMore(getUserFundingRateRecords, {
        initialPageSize: 10,
        formatter: (res) => res.data?.list,
        initialParams: { coType: 1 }, // 美股
    })

    useImperativeHandle(ref, () => ({
        loadMore: () => {
            loadMore()
        },
        refresh: () => {
            return Promise.resolve(onRefresh)
        },
    }))

    // 处理加载更多
    useEffect(() => {
        loadingMoreState(loadingMore)
    }, [loadingMore])

    useEffect(() => {
        handleDataEmpty(isEmpty(moneyRate))
    }, [moneyRate])
    return (
        <View>
            {moneyRate?.length > 0 &&
                moneyRate.map((item, index) => {
                    return (
                        <View
                            key={`${item.id}-${item.ctime}-${index}`}
                            className="bg-[--color-background-primary50] p-[12px] rounded-[16px] mt-[12px]"
                        >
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
                                    value: item.symbol + '.M-' + item.settleCoin,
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
                                    value: item.fundAmt > 0 ? '+' + item.fundAmt : item.fundAmt,
                                    size: 'sm',
                                    weight: 'bold',
                                    color: Number(item.fundAmt) > 0 ? 'green' : 'red',
                                }}
                                className="py-1"
                            />
                        </View>
                    )
                })}
        </View>
    )
}

export default forwardRef(ContractMoneyRate)
