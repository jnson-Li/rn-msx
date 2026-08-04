import React, { useRef } from 'react'
import { View, Pressable, FlatList, RefreshControl, StyleSheet } from 'react-native'
import { useState, useEffect, useCallback, useMemo } from 'react'
import { HStack, Input, InputField } from '@/components/ui'
import { stockLimitOrders, stockCancel, stockTrade } from '@/api/us-trade.js'
import { useTranslation } from 'react-i18next'
import { useNavigation, useIsFocused } from '@react-navigation/native'
import { navigateToStonks100Chart } from '@/utils/rwaSpotChartNav.js'
import { getFormatTimeStr } from '@/utils/data.js'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import { useSelector } from 'react-redux'
import { useToast } from '@/hooks/useToast.jsx'
import { emitter } from '@/utils/bus'
import StageSliderReanimated from '@/components/StageSliderReanimated'
import { jsTheme } from '@/theme/jstheme'
import {
    Actionsheet,
    ActionsheetContent,
    ActionsheetDragIndicator,
    ActionsheetDragIndicatorWrapper,
    ActionsheetBackdrop,
} from '@/components/ui/actionsheet'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import AppText from '@/components/AppText'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'
import TradeOrdersListSkeleton from '@/views/trade/components/TradeOrdersListSkeleton'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

const CurrentEntrustment = ({
    fillContainer = false,
    nestedInScrollView = true,
    removeBottomPadding = false,
    chartNavigationMode = 'replace',
    source = 'all', // 来源：all-全部（默认） / spot-现货（过滤掉 MSX） / crypto-加密货币（只保留 USDT、MSX）
    onOrderCountChange,
}) => {
    const navigation = useNavigation()
    const isFocused = useIsFocused()
    const { t, i18n } = useTranslation()
    const [currentOrderList, setCurrentOrderList] = useState([])
    const [loading, setLoading] = useState(true)
    const { theme, isLoggedIn, priceColorConfig } = useSelector((state) => state.user)
    const toast = useToast()
    const [showModifySheet, setShowModifySheet] = useState(false)
    const [editLoading, setEditLoading] = useState(false)
    const [editingOrder, setEditingOrder] = useState(null)
    const [editPrice, setEditPrice] = useState('')
    const [editVolume, setEditVolume] = useState('')
    const [sliderSeed, setSliderSeed] = useState(0)
    const cancelOrderClickRef = useRef({})

    const getStockLimitOrders = useCallback(async ({ silent = false } = {}) => {
        if (!silent) setLoading(true)
        try {
            const res = await stockLimitOrders({ symbol: '', userId: 1 })
            if (res && res.extra.code === 0) {
                setCurrentOrderList(res.data)
            }
        } catch (error) {
            console.error('[ getStockLimitOrders-error ] >', error)
        } finally {
            if (!silent) setLoading(false)
        }
    }, [])

    const handleCancelOrder = async (item) => {
        // 限制点击频率
        const orderId = item?.id
        const now = Date.now()

        if (orderId && now - (cancelOrderClickRef.current[orderId] ?? 0) < 2000) {
            return
        }

        if (orderId) {
            cancelOrderClickRef.current[orderId] = now
        }
        const res = await stockCancel({
            userId: 1,
            orderId,
        })
        if (res.extra.code == 0) {
            toast.show({
                message: t('stonks_order_cancelled_successfully'),
                type: 'success',
            })
            emitter.emit('DEALS_DONE')
        } else {
            toast.show({
                message: res.extra.msg,
                type: 'error',
            })
        }
    }

    const normalizeNumericInput = (text) => {
        if (!text) return ''
        const normalized = text.replace(/[^0-9.]/g, '')
        const firstDot = normalized.indexOf('.')
        if (firstDot < 0) return normalized
        return normalized.slice(0, firstDot + 1) + normalized.slice(firstDot + 1).replace(/\./g, '')
    }

    const toTrimmedNumberString = (num) => {
        if (!Number.isFinite(num)) return '0'
        return num.toFixed(8).replace(/\.?0+$/, '')
    }

    const getSideLabel = useCallback(
        (side) => {
            return side === 'BUY' ? t('stonks_history_buy') : t('stonks_history_sell')
        },
        [i18n?.language],
    )

    const openModifyOrderSheet = (item) => {
        setEditingOrder(item)
        setEditPrice(item?.price != null ? String(item.price) : '')
        setEditVolume(item?.volume != null ? String(item.volume) : '')
        setSliderSeed((v) => v + 1)
        setShowModifySheet(true)
    }

    const closeModifyOrderSheet = () => {
        setShowModifySheet(false)
        setEditingOrder(null)
        setEditPrice('')
        setEditVolume('')
    }

    const handleModifyOrder = async () => {
        if (!editingOrder || editLoading) return
        const price = Number(editPrice)
        const volume = Number(editVolume)
        if (!(price > 0) || !(volume > 0)) {
            toast.show({
                message: '请输入有效的价格和数量',
                type: 'error',
            })
            return
        }

        setEditLoading(true)
        try {
            const cancelRes = await stockCancel({
                userId: 1,
                orderId: editingOrder.id,
            })
            if (cancelRes?.extra?.code !== 0) {
                toast.show({
                    message: cancelRes?.extra?.msg || t('swaptrade_orders_text_details_canceled'),
                    type: 'error',
                })
                return
            }

            const tradeRes = await stockTrade({
                userId: 1,
                symbol: editingOrder.symbol,
                side: editingOrder.side,
                priceType: 1,
                price,
                vol: volume,
                amt: price * volume,
            })

            if (tradeRes?.extra?.code === 0) {
                toast.show({
                    message: t('stonks_order_placed'),
                    type: 'success',
                })
                closeModifyOrderSheet()
                emitter.emit('DEALS_DONE')
                return
            }

            toast.show({
                message: tradeRes?.extra?.msg || t('stonks_order_placed'),
                type: 'error',
            })
        } catch (error) {
            toast.show({
                message: error?.message || '修改订单失败',
                type: 'error',
            })
        } finally {
            setEditLoading(false)
        }
    }

    useEffect(() => {
        if (currentOrderList.length == 0 && isLoggedIn) {
            getStockLimitOrders()
        } else if (!isLoggedIn) {
            setLoading(false)
        }
    }, [currentOrderList.length, getStockLimitOrders, isLoggedIn])

    useEffect(() => {
        const onDealsDone = () => getStockLimitOrders()
        emitter.on('DEALS_DONE', onDealsDone)
        return () => emitter.off('DEALS_DONE', onDealsDone)
    }, [getStockLimitOrders])

    // 根据来源过滤委托列表：spot 过滤掉 MSX；crypto 只保留 USDT、MSX；all 不过滤
    const displayOrderList = useMemo(() => {
        const list = currentOrderList || []
        if (source === 'spot') {
            return list.filter((item) => item?.symbol !== 'MSX')
        }
        if (source === 'crypto') {
            return list.filter((item) => item?.symbol === 'USDT' || item?.symbol === 'MSX')
        }
        return list
    }, [currentOrderList, source])

    // Tab 数量与列表展示保持一致；loading 且空列表时不回写，避免 remount 把 Tab 数量闪成 0
    useEffect(() => {
        if (loading && displayOrderList.length === 0) return
        onOrderCountChange?.(displayOrderList.length)
    }, [displayOrderList.length, loading, onOrderCountChange])

    // 挂单被撮合成交时不会发 DEALS_DONE，静默轮询以刷新列表与数量
    useEffect(() => {
        if (!isFocused || !isLoggedIn) return undefined
        const timerId = setInterval(() => {
            getStockLimitOrders({ silent: true })
        }, 5000)
        return () => clearInterval(timerId)
    }, [getStockLimitOrders, isFocused, isLoggedIn])

    const fillStyle = fillContainer
        ? nestedInScrollView
            ? styles.rootFillScroll
            : styles.rootFill
        : undefined
    const listStyle = fillContainer
        ? nestedInScrollView
            ? styles.listFillScroll
            : styles.listFill
        : undefined

    return (
        <View
            className={nestedInScrollView ? 'bg-[--bg-color]' : 'flex-1 bg-[--bg-color]'}
            style={[styles.root, fillStyle, removeBottomPadding && styles.rootNoBottomPadding]}
        >
            <FlatList
                data={displayOrderList}
                style={listStyle}
                scrollEnabled={!nestedInScrollView}
                contentContainerStyle={
                    displayOrderList.length === 0
                        ? loading
                            ? styles.loadingListContent
                            : styles.emptyListContent
                        : undefined
                }
                renderItem={({ item, index }) => (
                    <View
                        key={index}
                        className="border-b border-[--color-border-line]"
                        style={styles.card}
                    >
                        <HStack className="items-center justify-between">
                            <HStack className="items-center">
                                <View
                                    className="flex-row items-center justify-center rounded-md"
                                    style={[
                                        styles.sideBadge,
                                        {
                                            backgroundColor:
                                                item.side === 'BUY'
                                                    ? priceColorConfig?.upColor || '#00C805'
                                                    : priceColorConfig?.downColor || '#FF5000',
                                        },
                                    ]}
                                >
                                    <AppText
                                        className="text-[#fff]"
                                        style={styles.sideBadgeText}
                                        fontFamily="regular"
                                    >
                                        {getSideLabel(item.side)}
                                    </AppText>
                                </View>
                                <Pressable
                                    onPress={() =>
                                        navigateToStonks100Chart(navigation, item, {
                                            mode: chartNavigationMode,
                                        })
                                    }
                                    hitSlop={6}
                                >
                                    <HStack className="items-center">
                                        <AppText
                                            className="font-[500] text-[--color-text]"
                                            style={styles.symbolText}
                                            fontFamily="medium"
                                            useFontForAllLanguages
                                        >
                                            {String(item.symbol).toUpperCase() == 'MSX'
                                                ? item.symbol
                                                : item.symbol + '.M'}
                                        </AppText>
                                        <AppText
                                            className="text-[--color-text]"
                                            style={styles.symbolText}
                                            fontFamily="regular"
                                            useFontForAllLanguages
                                        >
                                            /USDT
                                        </AppText>
                                    </HStack>
                                </Pressable>
                            </HStack>
                            <Pressable
                                className="bg-[--color-background-primary100] flex-row"
                                onPress={() => handleCancelOrder(item)}
                                style={styles.cancelButton}
                            >
                                <AppText
                                    className="text-[--color-text]"
                                    style={styles.cancelButtonText}
                                    fontFamily="medium"
                                >
                                    {t('stonks_cancelled_order')}
                                </AppText>
                            </Pressable>
                        </HStack>
                        <HStack className="items-center justify-between">
                            <HStack className="items-center">
                                <AppText
                                    className="text-[--color-text-weak]"
                                    style={styles.metaText}
                                    fontFamily="regular"
                                >
                                    {`${t('rwa_price_label')}`}
                                </AppText>
                                <AppText
                                    className="text-[--color-text-weak]"
                                    style={styles.metaText}
                                    fontFamily="regular"
                                    useFontForAllLanguages
                                >
                                    (USDT)
                                </AppText>
                            </HStack>
                            <HStack className="items-center" style={styles.valueWithMarker}>
                                <AppText
                                    className="font-[500] text-[--color-text]"
                                    style={styles.valueText}
                                    fontFamily="medium"
                                    useFontForAllLanguages
                                >
                                    {formatNumberWithCommasFixed2(item.price, '0.00')}
                                </AppText>
                                {/* <Pressable
                                    activeOpacity={0.8}
                                    onPress={() => openModifyOrderSheet(item)}
                                    style={styles.markerButton}
                                >
                                    <AppText
                                        className="text-[--color-text-subtle]"
                                        style={styles.valueMarker}
                                        fontFamily="regular"
                                    >
                                        ✎
                                    </AppText>
                                </Pressable> */}
                            </HStack>
                        </HStack>

                        <HStack className="items-center justify-between">
                            <HStack className="items-center">
                                <AppText
                                    className="text-[--color-text-weak]"
                                    style={styles.metaText}
                                    fontFamily="regular"
                                >
                                    {t('ok_component_okline_onchart_tooltip_order_quantity')}
                                </AppText>
                                <AppText
                                    className="text-[--color-text-weak]"
                                    style={styles.metaText}
                                    fontFamily="regular"
                                    useFontForAllLanguages
                                >
                                    (
                                    {String(item.symbol).toUpperCase() == 'MSX'
                                        ? item.symbol
                                        : item.symbol + '.M'}
                                    )
                                </AppText>
                            </HStack>
                            <AppText
                                className="text-[--color-text]"
                                style={styles.valueText}
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                {item.volume}
                            </AppText>
                        </HStack>
                        {/* 加密货币（source === 'crypto'），或当前币种为 MSX 时，显示成交数量、成交金额 */}
                        {(source === 'crypto' || String(item.symbol).toUpperCase() === 'MSX') && (
                            <>
                                    <HStack className="items-center justify-between">
                                        <HStack className="items-center">
                                            <AppText
                                                className="text-[--color-text-weak]"
                                                style={styles.metaText}
                                                fontFamily="regular"
                                            >
                                                {t('stonks_filled_quantity')}
                                            </AppText>
                                            <AppText
                                                className="text-[--color-text-weak]"
                                                style={styles.metaText}
                                                fontFamily="regular"
                                                useFontForAllLanguages
                                            >
                                                (
                                                {String(item.symbol).toUpperCase() == 'MSX'
                                                    ? item.symbol
                                                    : item.symbol + '.M'}
                                                )
                                            </AppText>
                                        </HStack>
                                        <AppText
                                            className="text-[--color-text]"
                                            style={styles.valueText}
                                            fontFamily="medium"
                                            useFontForAllLanguages
                                        >
                                            {Number(item.filledVol) > 0 ? item.filledVol : '--'}
                                        </AppText>
                                    </HStack>
                                    <HStack className="items-center justify-between">
                                        <HStack className="items-center">
                                            <AppText
                                                className="text-[--color-text-weak]"
                                                style={styles.metaText}
                                                fontFamily="regular"
                                            >
                                                {t('rwa_currency_unit_amt')}
                                            </AppText>
                                            <AppText
                                                className="text-[--color-text-weak]"
                                                style={styles.metaText}
                                                fontFamily="regular"
                                                useFontForAllLanguages
                                            >
                                                (USDT)
                                            </AppText>
                                        </HStack>
                                        <AppText
                                            className="text-[--color-text]"
                                            style={styles.valueText}
                                            fontFamily="medium"
                                            useFontForAllLanguages
                                        >
                                            {Number(item.filledAmt) > 0 ? item.filledAmt : '--'}
                                        </AppText>
                                    </HStack>
                            </>
                        )}

                        {/* <HStack className="items-center justify-between">
                            <AppText
                                className="text-[--color-text-weak]"
                                style={styles.metaText}
                                fontFamily="regular"
                            >
                                {t('stonks_fill_rate')}
                            </AppText>
                            <AppText
                                className="font-[500] text-[--color-text]"
                                style={styles.valueText}
                                fontFamily="medium"
                            >
                                {Number(item.volume || 0) > 0
                                    ? `${(
                                          (Number(
                                              item.dealVolume ??
                                                  item.doneVolume ??
                                                  item.tradeVolume ??
                                                  0,
                                          ) /
                                              Number(item.volume || 0)) *
                                          100
                                      ).toFixed(2)}%`
                                    : '0.00%'}
                            </AppText>
                        </HStack> */}
                        <HStack className="items-center justify-between">
                            <AppText
                                className="text-[--color-text-weak]"
                                style={styles.metaText}
                                fontFamily="regular"
                            >
                                {`${t('swaptrade_home_txs_time')}`}
                            </AppText>
                            <AppText
                                className="text-[--color-text]"
                                style={styles.valueText}
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                {getFormatTimeStr(item.createTime)}
                            </AppText>
                        </HStack>
                    </View>
                )}
                ListEmptyComponent={
                    loading ? (
                        <TradeOrdersListSkeleton includeHorizontalPadding={false} />
                    ) : (
                        <View
                            style={styles.emptyStateWrap}
                            className="flex-col items-center justify-center flex-1"
                        >
                            <NoDataIcon size={108} fill={''} />
                            <AppText
                                className="text-[12px] font-[400] text-center text-[--color-text] mt-[20px]"
                                style={styles.noDataText}
                                fontFamily="regular"
                            >
                                {t('stonks_new_rwa_no_commission_order')}
                            </AppText>
                        </View>
                    )
                }
                keyExtractor={(item, index) => index.toString()}
                showsVerticalScrollIndicator={false}
                removeClippedSubviews={false}
                initialNumToRender={10}
                maxToRenderPerBatch={5}
                windowSize={21}
                refreshControl={
                    <RefreshControl
                        tintColor="#d9d9d9"
                        refreshing={loading}
                        onRefresh={() => {
                            getStockLimitOrders()
                        }}
                    />
                }
            />
            <Actionsheet isOpen={showModifySheet} snapPoints={[62]} onClose={closeModifyOrderSheet}>
                <ActionsheetBackdrop className="bg-[#444]" />
                <ActionsheetContent
                    className="bg-[--bg-color] border-0"
                    style={styles.modifySheetContent}
                >
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator
                            className="bg-[--color-text-subtle]"
                            style={styles.dragIndicator}
                        />
                    </ActionsheetDragIndicatorWrapper>
                    <AppText
                        className="text-[--color-text]"
                        style={styles.modifyTitle}
                        fontFamily="semibold"
                    >
                        修改订单
                    </AppText>

                    {editingOrder && (
                        <>
                            <HStack className="items-center" style={styles.modifyPairRow}>
                                <View
                                    className="items-center justify-center"
                                    style={[
                                        styles.modifySideTag,
                                        {
                                            backgroundColor:
                                                editingOrder.side === 'BUY'
                                                    ? priceColorConfig?.upColor || '#00C805'
                                                    : priceColorConfig?.downColor || '#FF5000',
                                        },
                                    ]}
                                >
                                    <AppText style={styles.modifySideTagText} fontFamily="regular">
                                        {getSideLabel(editingOrder.side)}
                                    </AppText>
                                </View>
                                <AppText
                                    className="text-[--color-text]"
                                    style={styles.modifyPairText}
                                    fontFamily="medium"
                                    useFontForAllLanguages
                                >
                                    {editingOrder.symbol}.M/USDT
                                </AppText>
                            </HStack>

                            <View
                                className="bg-[--color-background-primary50]"
                                style={styles.modifyFieldWrap}
                            >
                                <AppText
                                    className="text-[--color-text-subtle]"
                                    style={styles.modifyFieldLabel}
                                    fontFamily="regular"
                                >
                                    {t('ok_component_okline_depth_entrust_price')}
                                </AppText>
                                <HStack className="items-center justify-between">
                                    <Input
                                        className="border-0 bg-[transparent] flex-1"
                                        variant="outline"
                                        size="md"
                                    >
                                        <InputField
                                            className="text-[--color-text] px-0 font-[600]"
                                            style={styles.modifyInputField}
                                            placeholder="0.0"
                                            keyboardType="numeric"
                                            value={editPrice}
                                            onChangeText={(val) =>
                                                setEditPrice(normalizeNumericInput(val))
                                            }
                                        />
                                    </Input>
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.modifyUnitText}
                                        fontFamily="regular"
                                        useFontForAllLanguages
                                    >
                                        USDT
                                    </AppText>
                                </HStack>
                            </View>

                            <View
                                className="bg-[--color-background-primary50]"
                                style={styles.modifyFieldWrap}
                            >
                                <AppText
                                    className="text-[--color-text-subtle]"
                                    style={styles.modifyFieldLabel}
                                    fontFamily="regular"
                                >
                                    {t('ok_component_okline_onchart_tooltip_order_quantity')}
                                </AppText>
                                <HStack className="items-center justify-between">
                                    <Input
                                        className="border-0 bg-[transparent] flex-1"
                                        variant="outline"
                                        size="md"
                                    >
                                        <InputField
                                            className="text-[--color-text] px-0 font-[600]"
                                            style={styles.modifyInputField}
                                            placeholder="0.0"
                                            keyboardType="numeric"
                                            value={editVolume}
                                            onChangeText={(val) =>
                                                setEditVolume(normalizeNumericInput(val))
                                            }
                                        />
                                    </Input>
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.modifyUnitText}
                                        fontFamily="regular"
                                        useFontForAllLanguages
                                    >
                                        {editingOrder.symbol}.M
                                    </AppText>
                                </HStack>
                            </View>

                            <StageSliderReanimated
                                key={`modify-slider-${sliderSeed}`}
                                stages={5}
                                initialStage={0}
                                activeColor={jsTheme[theme].colorText}
                                inactiveColor={jsTheme[theme].colorBackgroundPrimary100}
                                circleRadius={4}
                                dotSize={10}
                                lineThickness={2}
                                onPercentChange={(pct) => {
                                    const baseVol = Number(editingOrder?.volume || 0)
                                    if (!(baseVol > 0)) return
                                    setEditVolume(toTrimmedNumberString((baseVol * pct) / 100))
                                }}
                                style={styles.modifySlider}
                            />

                            <Pressable
                                disabled={editLoading}
                                className="bg-[#ADFF2F] items-center justify-center"
                                style={styles.modifyConfirmButton}
                                onPress={handleModifyOrder}
                            >
                                <AppText style={styles.modifyConfirmText} fontFamily="semibold">
                                    {editLoading ? '...' : t('commonall_filter_btn_apply')}
                                </AppText>
                            </Pressable>
                        </>
                    )}
                </ActionsheetContent>
            </Actionsheet>
        </View>
    )
}

const styles = StyleSheet.create({
    root: {
        paddingHorizontal: scaleUp(16),
        paddingBottom: scaleUpVertical(32),
    },
    rootNoBottomPadding: {
        paddingBottom: 0,
    },
    rootFill: {
        flex: 1,
    },
    rootFillScroll: {
        minHeight: scaleUpVertical(260),
    },
    listFill: {
        flex: 1,
    },
    listFillScroll: {
        minHeight: scaleUpVertical(260),
    },
    card: {
        gap: scaleUpVertical(8),
        paddingVertical: scaleUpVertical(16),
    },
    sideBadge: {
        borderRadius: scaleUp(4),
        paddingHorizontal: scaleUp(4),
        paddingVertical: scaleUpVertical(3),
        marginRight: scaleUp(8),
        alignItems: 'center',
        justifyContent: 'center',
    },
    sideBadgeText: {
        color: '#fff',
        fontSize: scaleUpFont(12),
        includeFontPadding: false,
    },
    symbolText: {
        fontSize: scaleUpFont(16),
        lineHeight: scaleUpFont(22),
    },
    cancelButton: {
        borderRadius: scaleUp(4),
        paddingHorizontal: scaleUp(12),
        paddingVertical: scaleUp(2),
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelButtonText: {
        fontSize: scaleUpFont(14),
        // textAlign: 'center',
    },
    metaText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(18),
    },
    valueText: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(18),
        fontWeight: '500',
    },
    valueWithMarker: {
        gap: scaleUp(6),
    },
    valueMarker: {
        fontSize: scaleUpFont(14),
    },
    markerButton: {
        padding: scaleUp(2),
    },
    dragIndicator: {
        width: scaleUp(40),
        marginBottom: scaleUpVertical(6),
    },
    modifySheetContent: {
        paddingBottom: scaleUpVertical(28),
        paddingHorizontal: scaleUp(16),
    },
    modifyTitle: {
        fontSize: scaleUpFont(28),
        lineHeight: scaleUpFont(36),
        fontWeight: '600',
        marginBottom: scaleUpVertical(20),
    },
    modifyPairRow: {
        marginBottom: scaleUpVertical(18),
        gap: scaleUp(8),
    },
    modifySideTag: {
        borderRadius: scaleUp(6),
        width: scaleUp(24),
        height: scaleUp(24),
        alignItems: 'center',
        justifyContent: 'center',
    },
    modifySideTagText: {
        color: '#fff',
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(18),
        fontWeight: '600',
    },
    modifyPairText: {
        fontSize: scaleUpFont(30),
        lineHeight: scaleUpFont(36),
        fontWeight: '600',
    },
    modifyFieldWrap: {
        borderRadius: scaleUp(10),
        paddingHorizontal: scaleUp(12),
        paddingTop: scaleUpVertical(8),
        paddingBottom: scaleUpVertical(2),
        marginBottom: scaleUpVertical(12),
    },
    modifyFieldLabel: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(18),
    },
    modifyInputField: {
        minHeight: scaleUpVertical(36),
        fontSize: scaleUpFont(30),
        lineHeight: scaleUpFont(36),
    },
    modifyUnitText: {
        fontSize: scaleUpFont(30),
        lineHeight: scaleUpFont(36),
        fontWeight: '600',
        marginLeft: scaleUp(8),
    },
    modifySlider: {
        height: scaleUpVertical(42),
        marginBottom: scaleUpVertical(18),
        marginTop: scaleUpVertical(4),
    },
    modifyConfirmButton: {
        borderRadius: scaleUp(28),
        minHeight: scaleUpVertical(52),
    },
    modifyConfirmText: {
        color: '#000',
        fontSize: scaleUpFont(20),
        lineHeight: scaleUpFont(24),
        fontWeight: '600',
    },
    emptyState: {
        paddingTop: scaleUpVertical(32),
    },
    emptyImage: {
        width: scaleUp(150),
        height: scaleUp(150),
    },
    emptyText: {
        fontSize: scaleUpFont(16),
        lineHeight: scaleUpFont(22),
    },
    symbolTextWeak: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(14),
    },
    noDataText: {
        fontSize: scaleUpFont(13),
        lineHeight: scaleUpFont(19),
    },
    emptyListContent: {
        flexGrow: 1,
        justifyContent: 'center',
        minHeight: scaleUpVertical(260),
    },
    loadingListContent: {
        flexGrow: 1,
    },
    emptyStateWrap: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
})

export default CurrentEntrustment
