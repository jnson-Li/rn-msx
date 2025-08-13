import React, { useRef, useState, useEffect, useImperativeHandle, forwardRef } from 'react'
import { View, Text, Pressable, TouchableOpacity } from 'react-native'
import SettingRow from '@/components/SettingRow'
import { getStockContractHistoryPositions } from '@/api/contract'
import { useToast } from '@/hooks/useToast.jsx'
import { useTranslation } from 'react-i18next'
import { truncateDecimals } from '@/utils/utils.js'
import { formatTimestamp } from '@/utils/utils.js'
import { useLoadMore } from '@/hooks/useLoadMore.js'
import { isEmpty } from '@/views/contract/utils/index.js'
import Icon from '@/components/Icon'
function ContractHoldingHistory({ loadingMoreState, handleDataEmpty, shareDialogRef }, ref) {
    // const [positionHistory, setPositionHistory] = useState([])
    const toast = useToast()
    const { t } = useTranslation()
    const {
        data: positionHistory,
        loadMore,
        refreshing,
        onRefresh,
        loadingMore,
    } = useLoadMore(getStockContractHistoryPositions, {
        initialPageSize: 10, // 设置每页数据量
        formatter: (res) => res.data?.list,
    })
    // useEffect(() => {
    //     getStockContractHistoryPositions({ PageSize: 10000, PageIndex: 1 })
    //         .then((res) => {
    //             setPositionHistory(res.data.list)
    //         })
    //         .catch((err) => {})
    //     setPositionHistory(data)
    // }, [data])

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
        handleDataEmpty(isEmpty(positionHistory))
    }, [positionHistory])
    return (
        <>
            {positionHistory.length > 0 &&
                positionHistory.map((item, index) => {
                    return (
                        <View
                            key={`${item.id}-${item.ctime}-${index}`}
                            className="bg-[--color-background-primary50] p-[12px] rounded-[16px] mb-3"
                        >
                            <View className="flex-row items-center justify-between">
                                <View className="flex-row items-center gap-[8px] mb-[10px]">
                                    <View
                                        className={`pb-[2px] pt-[1px] px-[4px] bg-[${item.longFlag === 1 ? '--color-text-up' : '--color-text-down'}] rounded-[4px]`}
                                    >
                                        <Text className="text-[#fff] text-center text-[12px] font-[600]">
                                            {item.longFlag == 1
                                                ? `${t('stonks_open_long')}`
                                                : `${t('stonks_open_short')}`}
                                        </Text>
                                    </View>
                                    <Text className="text-[--color-text] text-[14px] font-[500] ">
                                        {item.symbol + '.M-USD'}
                                    </Text>
                                    <Text className="text-[--color-text] text-[12px] font-[400] ">
                                        {t('commonall_filter_dropdown_perpetual')}
                                    </Text>
                                    <Text
                                        className={`text-[${item.longFlag === 1 ? '--color-text-up' : '--color-text-down'}] text-[14px] font-[500] `}
                                    >
                                        {item.marginMode == 1
                                            ? t('trade_charts_subtitle_riskreward_crossposition')
                                            : t('trade_charts_subtitle_riskreward_isoposition')}
                                    </Text>
                                </View>
                                <TouchableOpacity
                                    hitSlop={50}
                                    onPress={() => {
                                        // console.log('item', item)

                                        shareDialogRef.current?.open({
                                            ...item,
                                            entrance: 'holdingHistory',
                                        })
                                    }}
                                >
                                    <Icon size={18} color="--color-text" icon="&#xe606;" />
                                </TouchableOpacity>
                                {/* <Text className="text-[--color-text-weak] text-[14px] font-[400] ">
                                    {item.posStatus == 1
                                        ? `${t('stonks_un_close_position')}`
                                        : item.posStatus == 3
                                          ? `${t('stonks_frozen_position')}`
                                          : `${t('stonks_has_close_position')}`}
                                </Text> */}
                            </View>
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
                                    value:
                                        item.realPnl > 0
                                            ? '+' + truncateDecimals(Math.abs(item.realPnl), 2)
                                            : item.realPnl < 0
                                              ? '-' + truncateDecimals(Math.abs(item.realPnl), 2)
                                              : '0',
                                    color:
                                        item.realPnl > 0
                                            ? 'green'
                                            : item.realPnl < 0
                                              ? 'red'
                                              : 'grey',
                                    fontSize: 'lg',
                                    weight: 'bold',
                                }}
                                rightContent={{
                                    value: `${item.sellVolTotal} ${item.symbol + '.M'}`,
                                    color: 'black',
                                    weight: 'bold',
                                }}
                                className="pt-1"
                            />
                            <SettingRow
                                leftContent={{
                                    value:
                                        t('stonks_opening_prices') +
                                        '/' +
                                        t('stonks_closing_price'),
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
                                    value: `${truncateDecimals(
                                        item.avgPrice,
                                        2,
                                    )}/${truncateDecimals(item.closePrice, 2)}`,
                                    weight: 'bold',
                                }}
                                rightContent={{
                                    value: item.buyVolTotal,
                                    weight: 'bold',
                                }}
                                className="pb-2"
                            />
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
                })}
        </>
    )
}

export default forwardRef(ContractHoldingHistory)
