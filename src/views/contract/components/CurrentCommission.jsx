import React, {
    useState,
    useEffect,
    useCallback,
    useImperativeHandle,
    forwardRef,
    useMemo,
} from 'react'
import AppText from '@/components/AppText'
import { View, TouchableOpacity, FlatList, ActivityIndicator, Pressable } from 'react-native'
import { cancelStockContractOrder, getStockContractLimitOrders } from '@/api/contract'
import { useSelector } from 'react-redux'
import { formatTimestamp } from '@/utils/utils.js'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/useToast.jsx'
import { useLoadMore } from '@/hooks/useLoadMore.js'
import { isEmpty } from '@/views/contract/utils/index.js'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import { scale, verticalScale } from '@/utils/size-matters'
import { proportStyles } from '@/styles/proportStyles'

// 当前委托
function CurrentCommission(
    { loadingMoreState, currentCommissionList = [], cancleOrderOnChange },
    ref,
) {
    const contract = useSelector((state) => state.contract)
    const { t, i18n } = useTranslation()
    const toast = useToast()
    const symbol = contract.currentContract?.symbol
    const isEnglish = (i18n.resolvedLanguage || i18n.language) === 'en'
    const textJoiner = isEnglish ? ' ' : ''
    const normalizedCurrentCommissionList = Array.isArray(currentCommissionList)
        ? currentCommissionList
        : []

    // const {
    //     data: currentCommissionList,
    //     loadMore,
    //     refreshing,
    //     onRefresh,
    //     loadingMore,
    // } = useLoadMore(getStockContractLimitOrders, {
    //     initialPageSize: 100,
    //     formatter: (res) => res.data,
    // })

    // useImperativeHandle(ref, () => ({
    //     loadMore: () => {
    //         loadMore()
    //     },
    //     refresh: () => {
    //         return Promise.resolve(onRefresh)
    //     },
    // }))

    // useEffect(() => {
    //     loadingMoreState(loadingMore)
    // }, [loadingMore, loadingMoreState])

    // 使用 useCallback 缓存取消订单函数
    const cancelOrder = useCallback(
        (orderId) => {
            cancelStockContractOrder({ orderId })
                .then(() => {
                    toast.show({
                        message: t('stonks_order_cancelled_successfully') || '撤单成功',
                        type: 'success',
                        // duration: 2000,
                        // position: 'top',
                        // offset: -80,
                    })
                    cancleOrderOnChange()
                })
                .catch((error) => {
                    toast.show({
                        message: t('stonks_cancel_failed') || '撤单失败',
                        type: 'error',
                        // duration: 2000,
                        // position: 'top',
                        // offset: -80,
                    })
                    console.error('Cancel order error:', error)
                })
        },
        [toast, t],
    )

    const OrderItem = useCallback(
        ({ item, index }) => {
            // 计算开平仓和多空方向的显示文本
            const getPositionText = () => {
                const openText = item.openFlag === 1 ? t('stonks_open') : t('stonks_close')
                const directionText =
                    item.longFlag === 1 ? t('stonks_open_long') : t('stonks_open_short')
                return `${openText}${directionText}`
            }

            // 获取背景颜色
            const getPositionBgColor = () => {
                if (item.openFlag === 1) {
                    return item.longFlag === 1 ? '--color-text-up' : '--color-text-down'
                } else if (item.openFlag === 2) {
                    return item.longFlag === 1 ? '--color-text-down' : '--color-text-up'
                }
                return '--color-text'
            }

            // 获取杠杆文本颜色
            const getLeverageColor = () => {
                return item.longFlag === 1 ? '--color-text-up' : '--color-text-down'
            }

            // 获取保证金模式文本
            const getMarginModeText = () => {
                return item.marginMode === 1
                    ? t('trade_charts_subtitle_riskreward_crossposition')
                    : t('trade_charts_subtitle_riskreward_isoposition')
            }

            // 获取触发条件文本
            const getTriggerConditionText = () => {
                if (item.triggerType === 1) return '--'

                let operator = ''
                if (item.triggerType === 2) {
                    operator =
                        (item.openFlag === 1 && item.longFlag === 1) ||
                        (item.openFlag === 2 && item.longFlag === 2)
                            ? '>='
                            : '<='
                } else if (item.triggerType === 3) {
                    operator =
                        (item.openFlag === 1 && item.longFlag === 1) ||
                        (item.openFlag === 2 && item.longFlag === 2)
                            ? '<='
                            : '>='
                }

                return `${t('stonks_latest_price')}${operator}${item.price}`
            }

            // 获取数量 symbol
            const getFilledAmountText = () => {
                return item.coType === 1
                    ? `${item.symbol}.M`
                    : item.coType === 2
                      ? item.symbol
                      : String(item.symbol).replace('USDT', '')
            }

            return (
                <View
                    key={`${item.orderId}-${item.ctime}-${index}`}
                    className="bg-[--color-background-primary50] mb-[10px]"
                    style={styles.commissionItemContainer}
                >
                    <View className="flex-row items-center justify-between">
                        <View className="flex-row items-center flex-1 flex-wrap gap-[8px] ">
                            <View
                                className={`bg-[${getPositionBgColor()}]`}
                                style={[proportStyles.pb2, proportStyles.ph4, proportStyles.br4]}
                            >
                                <AppText
                                    fontFamily="medium"
                                    className="text-[#fff] text-center font-[600]"
                                    style={proportStyles.fs12}
                                >
                                    {getPositionText()}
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
                                    useFontForAllLanguages
                                    fontFamily="medium"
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
                                    useFontForAllLanguages
                                    fontFamily="medium"
                                    style={proportStyles.fontSize12}
                                    className={`text-[${item.longFlag === 1 ? '--color-text-up' : '--color-text-down'}] font-[500]`}
                                >
                                    {item.marginMode === 1
                                        ? t('trade_charts_subtitle_riskreward_crossposition')
                                        : t('trade_charts_subtitle_riskreward_isoposition')}
                                    {item.leverage + 'X'}
                                </AppText>
                            </View>
                            {/* <AppText fontFamily="medium" className={`text-[${getLeverageColor()}] text-[14px] font-[500]`} useFontForAllLanguages>
                                {getMarginModeText()}
                                {item.leverage}X
                            </AppText> */}
                        </View>

                        <Pressable onPress={() => cancelOrder(item.id)}>
                            <View className="pb-[2px] pt-[2px] px-3 bg-[--color-background-primary100] rounded-[4px]">
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text] text-[14px] font-[500] text-center"
                                >
                                    {t('stonks_cancelled_order')}
                                </AppText>
                            </View>
                        </Pressable>
                    </View>

                    <View className="flex-row items-center justify-between py-1">
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-weak] font-[400]"
                        >
                            {t('swaptrade_mid_label_price')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[500]"
                            useFontForAllLanguages
                            style={proportStyles.fs12}
                        >
                            {item.price}
                        </AppText>
                    </View>

                    <View className="flex-row items-center justify-between py-1">
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-weak] font-[400]"
                        >
                            {`${t('commonall_colheader_title_amount')} (${getFilledAmountText()})`}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            useFontForAllLanguages
                            className="text-[--color-text] font-[500]"
                            style={proportStyles.fs12}
                        >
                            {item.vol}
                        </AppText>
                    </View>

                    <View className="flex-row items-center justify-between py-1">
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-weak] font-[400]"
                        >
                            {`${t('ok_component_okline_trade_record_filled')}${textJoiner}${t('commonall_colheader_title_amount')}${textJoiner}(${getFilledAmountText()})`}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[600]"
                            useFontForAllLanguages
                            style={proportStyles.fs12}
                        >
                            {0 + ' ' + getFilledAmountText()}
                        </AppText>
                    </View>

                    <View className="flex-row items-center justify-between py-1">
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-weak] font-[400]"
                        >
                            {t('stonks_margin')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            useFontForAllLanguages
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs12}
                        >
                            {item.orderMargin}
                        </AppText>
                    </View>

                    <View className="flex-row items-center justify-between py-1">
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-weak] font-[400]"
                        >
                            {t('stonks_trigger_condition')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs12}
                        >
                            {getTriggerConditionText()}
                        </AppText>
                    </View>

                    <View className="flex-row items-center justify-between py-1">
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-weak] font-[400]"
                        >
                            {t('commonall_enterfield_title_type')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs12}
                        >
                            {item.orderType === 1
                                ? t('stonks_limit_order')
                                : t('stonks_market_order')}
                        </AppText>
                    </View>

                    <View className="flex-row items-center justify-between py-1">
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-weak] font-[400]"
                        >
                            {t('commonall_text_title_time')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            useFontForAllLanguages
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs12}
                        >
                            {formatTimestamp(item.ctime, 'YYYY-MM-DD HH:mm:ss')}
                        </AppText>
                    </View>
                </View>
            )
        },
        [cancelOrder, t],
    )

    const keyExtractor = useCallback((item, index) => {
        return `${item.orderId}-${item.ctime}-${index}`
    }, [])

    if (normalizedCurrentCommissionList.length === 0)
        return <EmptyDataComponent customText={t('common_no_related_data')} showEmpty={true} />

    return (
        <>
            {normalizedCurrentCommissionList.map((item, index) => (
                <OrderItem key={keyExtractor(item, index)} item={item} index={index} />
            ))}
        </>
    )
}

const styles = {
    commissionItemContainer: {
        padding: scale(12),
        borderRadius: scale(16),
        // marginTop: verticalScale(12),
    },
}

export default forwardRef(CurrentCommission)
