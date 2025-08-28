import React, {
    useState,
    useEffect,
    useCallback,
    useImperativeHandle,
    forwardRef,
    use,
} from 'react'
import { View, Text, TouchableOpacity } from 'react-native'
import SettingRow from '@/components/SettingRow'
import { cancelStockContractOrder, getStockContractLimitOrders } from '@/api/contract'
import { useSelector } from 'react-redux'
import { formatTimestamp } from '@/utils/utils.js'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/useToast.jsx'
import { useLoadMore } from '@/hooks/useLoadMore.js'
import { isEmpty } from '@/views/contract/utils/index.js'
//当前委托
function CurrentCommission({ loadingMoreState, handleDataEmpty }, ref) {
    const contract = useSelector((state) => state.contract)
    const { t } = useTranslation()
    const toast = useToast()
    const symbol = contract.currentContract?.symbol

    const {
        data: currentCommissionList,
        loadMore,
        refreshing,
        onRefresh,
        loadingMore,
    } = useLoadMore(getStockContractLimitOrders, {
        initialPageSize: 1, // 设置每页数据量
        formatter: (res) => res.data,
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

    // 将data传递给父组件
    useEffect(() => {
        handleDataEmpty(isEmpty(currentCommissionList))
    }, [currentCommissionList])

    const cancelOrder = useCallback(
        (orderId) => {
            cancelStockContractOrder({ orderId }).then(() => {
                toast.show({
                    message: '撤单成功',
                    type: 'success',
                    duration: 2000,
                    position: 'top',
                    offset: -80,
                })
                onRefresh()
            })
        },
        [onRefresh],
    )
    return (
        <View>
            {currentCommissionList?.length > 0 &&
                currentCommissionList.map((item, index) => {
                    return (
                        <View
                            key={`${item.orderId}-${item.ctime}-${index}`}
                            className="bg-[--color-background-primary50] p-[12px] rounded-[16px] mt-[12px]"
                        >
                            <View className="flex-row items-center justify-between">
                                <View className="flex-row items-center flex-1 flex-wrap gap-[8px] mb-[10px]">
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
                                        <Text
                                            className={`text-[#fff] text-center text-[12px] font-[600]`}
                                        >
                                            {(item.openFlag == 1
                                                ? `${t('stonks_open')}`
                                                : `${t('stonks_close')}`) +
                                                (item.longFlag == 1
                                                    ? `${t('stonks_open_long')}`
                                                    : `${t('stonks_open_short')}`)}
                                        </Text>
                                    </View>
                                    <Text className="text-[--color-text] text-[14px] font-[500] ">
                                        {item?.symbol + '.M-USD'}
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
                                <TouchableOpacity onPress={() => cancelOrder(item.id)}>
                                    <View className="pb-[2px] pt-[2px] px-3 bg-[--color-background-primary100] rounded-[4px]">
                                        <Text className="text-[--color-text] text-[14px] font-[500] text-center">
                                            {t('stonks_cancelled_order')}
                                        </Text>
                                    </View>
                                </TouchableOpacity>
                            </View>
                            <SettingRow
                                leftContent={{
                                    value: t('swaptrade_mid_label_price'),
                                    color: 'weak',
                                }}
                                rightContent={{
                                    value: item.price,
                                    size: 'sm',
                                    weight: '500',
                                }}
                                className="py-1"
                            />
                            <SettingRow
                                leftContent={{
                                    value:
                                        t('commonall_colheader_title_amount') +
                                        ` (${item?.symbol})`,
                                    color: 'weak',
                                }}
                                rightContent={{
                                    value: item.vol,
                                    size: 'sm',
                                    weight: '500',
                                }}
                                className="py-1"
                            />
                            <SettingRow
                                leftContent={{
                                    value:
                                        t('ok_component_okline_trade_record_filled') +
                                        t('commonall_colheader_title_amount') +
                                        `(${item?.symbol})`,
                                    color: 'weak',
                                }}
                                rightContent={{
                                    value:
                                        item.triggerType === 1
                                            ? '0' + item.symbol + '.M'
                                            : t('stonks_close_all_positions'),
                                    // color: 'green',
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
                                    weight: 'bold',
                                    size: 'sm',
                                }}
                                className="py-1"
                            />
                            <SettingRow
                                leftContent={{
                                    value: t('stonks_trigger_condition'),
                                    color: 'weak',
                                }}
                                rightContent={{
                                    value:
                                        item.triggerType == 1
                                            ? '--'
                                            : `${t('stonks_latest_price')}${
                                                  item.triggerType == 2
                                                      ? (item.openFlag == 1 &&
                                                            item.longFlag == 1) ||
                                                        (item.openFlag == 2 && item.longFlag == 2)
                                                          ? '>='
                                                          : '<='
                                                      : item.triggerType == 3
                                                        ? (item.openFlag == 1 &&
                                                              item.longFlag == 1) ||
                                                          (item.openFlag == 2 && item.longFlag == 2)
                                                            ? '<='
                                                            : '>='
                                                        : ''
                                              }${item.price}`,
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
                                    weight: 'bold',
                                    size: 'sm',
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
                                    weight: 'bold',
                                    size: 'sm',
                                }}
                                className="py-1"
                            />
                        </View>
                    )
                })}
        </View>
    )
}

export default forwardRef(CurrentCommission)
