import React, { useState, useEffect, useImperativeHandle, forwardRef } from 'react'
import { View, Text } from 'react-native'
import SettingRow from '@/components/SettingRow'
import { getStockContractHistoryOrders } from '@/api/contract'
import { useSelector } from 'react-redux'
import { formatTimestamp } from '@/utils/utils.js'
import { useTranslation } from 'react-i18next'
import { useLoadMore } from '@/hooks/useLoadMore.js'
import { isEmpty } from '@/views/contract/utils/index.js'
function HistoryTrade({ loadingMoreState, handleDataEmpty }, ref) {
    const contract = useSelector((state) => state.contract)
    const { t } = useTranslation()
    const {
        data: orderList,
        loadMore,
        refreshing,
        onRefresh,
        loadingMore,
    } = useLoadMore(getStockContractHistoryOrders, {
        initialPageSize: 10,
        formatter: (res) => res.data?.list,
    })
    useImperativeHandle(ref, () => ({
        loadMore: () => {
            loadMore()
        },
        refresh: () => {
            return Promise.resolve(onRefresh)
        },
    }))

    useEffect(() => {
        loadingMoreState(loadingMore)
    }, [loadingMore])

    useEffect(() => {
        handleDataEmpty(isEmpty(orderList))
    }, [orderList])
    return (
        <View>
            {/* --color-text-down */}
            {orderList?.length > 0 &&
                orderList.map((item, index) => {
                    return (
                        <View
                            key={`${item.id}-${item.ctime}-${index}`}
                            className="bg-[--color-background-primary50] p-[12px] rounded-[16px] mb-[12px]"
                        >
                            <View className="flex-row items-center gap-[8px] mb-[10px]">
                                <View
                                    className={`pb-[2px] pt-[1px] px-[4px] bg-[${
                                        item.openFlag == 1
                                            ? item.longFlag == 1
                                                ? '--color-text-up'
                                                : '--color-text-down'
                                            : item.openFlag == 2
                                              ? item.longFlag == 1
                                                  ? '--color-text-down'
                                                  : '--color-text-up'
                                              : ''
                                    }] rounded-[4px]`}
                                >
                                    <Text className="text-[#fff] text-center text-[12px] font-[600]">
                                        {(item.openFlag == 1
                                            ? `${t('stonks_open')}`
                                            : `${t('stonks_close')}`) +
                                            (item.longFlag == 1
                                                ? `${t('stonks_open_long')}`
                                                : `${t('stonks_open_short')}`)}
                                    </Text>
                                </View>
                                <Text className="text-[--color-text] text-[14px] font-[500] ">
                                    {item.symbol}.M.USD
                                </Text>
                                <Text className="text-[--color-text] text-[12px] font-[400] ">
                                    {t('trade_pricelist_subtab_perpetual')}
                                </Text>
                                <Text
                                    className={`text-[${item.longFlag === 1 ? '--color-text-up' : '--color-text-down'}] text-[14px] font-[500] `}
                                >
                                    {item.marginMode === 1
                                        ? t('trade_charts_subtitle_riskreward_crossposition')
                                        : t('trade_charts_subtitle_riskreward_isoposition')}
                                    {item.leverage + 'X'}
                                </Text>
                            </View>
                            <SettingRow
                                leftContent={{
                                    value: t('stonks_average_fill_price'),
                                    color: 'weak',
                                }}
                                rightContent={{
                                    value: item.avgPrice,
                                    size: 'sm',
                                    weight: 'bold',
                                }}
                                className="py-1"
                            />
                            <SettingRow
                                leftContent={{
                                    value:
                                        t('commonall_colheader_title_amount') + `(${item.symbol})`,
                                    color: 'weak',
                                }}
                                rightContent={{
                                    value: item.vol,
                                    weight: 'bold',
                                    size: 'sm',
                                }}
                                className="py-1"
                            />
                            <SettingRow
                                leftContent={{
                                    value: t('commonall_column_tab_fees'),
                                    color: 'weak',
                                }}
                                rightContent={{
                                    value: item.realFee,
                                    weight: 'bold',
                                    size: 'sm',
                                }}
                                className="py-1"
                            />
                            <SettingRow
                                leftContent={{
                                    value: t('stonks_realized_pnl'),
                                    color: 'weak',
                                }}
                                rightContent={{
                                    value: item.realPnl + ' USD',
                                    color:
                                        item.realPnl > 0
                                            ? 'green'
                                            : item.realPnl == 0
                                              ? 'grey'
                                              : 'red',
                                    size: 'sm',
                                    weight: 'bold',
                                }}
                                className="py-1"
                            />
                            <SettingRow
                                leftContent={{
                                    value: t('commonall_enterfield_title_type'),
                                    color: 'weak',
                                }}
                                rightContent={{
                                    value:
                                        item.orderType === 1
                                            ? t('stonks_limit_order')
                                            : t('stonks_market_order'),
                                    color: 'weak',
                                    size: 'sm',
                                    weight: 'bold',
                                }}
                                className="py-1"
                            />
                            <SettingRow
                                leftContent={{
                                    value: t('commonall_text_title_time'),
                                    color: 'weak',
                                }}
                                rightContent={{
                                    value: formatTimestamp(item.ctime, 'YYYY-MM-DD HH:mm:ss'),
                                    color: 'weak',
                                    size: 'sm',
                                    weight: 'bold',
                                }}
                                className="py-1"
                            />
                            <SettingRow
                                leftContent={{
                                    value: t('stonks_margin'),
                                    color: 'weak',
                                }}
                                rightContent={{
                                    value: item.orderMargin,
                                    color: 'weak',
                                    size: 'sm',
                                    weight: 'bold',
                                }}
                                className="py-1"
                            />
                        </View>
                    )
                })}
        </View>
    )
}

export default forwardRef(HistoryTrade)
