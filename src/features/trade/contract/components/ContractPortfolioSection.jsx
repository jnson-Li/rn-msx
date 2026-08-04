import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { useDispatch, useSelector } from 'react-redux'

import AppText from '@/components/AppText'
import { Checkbox, CheckboxIndicator, CheckboxIcon } from '@/components/ui/checkbox'
import { CheckIcon } from '@/components/ui/icon'
import { cancelStockContractOrder, createStockContractOrder } from '@/api/contract'
import { useToast } from '@/hooks/useToast.jsx'
import { formatNumberWithCommasFixed2, formatTimestamp, truncateDecimals } from '@/utils/utils.js'
import HistoryIcon from '@/assets/icon/trade/HistoryIcon'
import DepositIcon from '@/assets/icon/trade/DepositIcon'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import ShareIcon from '@/assets/icon/trade/ShareIcon'
import ShareModal from '@/components/ShareModal'
import TradeBottomTabs from '@/features/trade/shared/components/TradeBottomTabs'
import { ContractInfoHeader } from '@/features/trade/contract/components/ContractInfoHeader'
import ContractStopProfitDialog from '@/features/trade/contract/components/ContractStopProfitDialog'
import ContractClosePositionDialog from '@/features/trade/contract/components/ContractClosePositionDialog'
import ContractAdjustMarginDialog from '@/features/trade/contract/components/ContractAdjustMarginDialog'
import ContractOneClickCloseConfirmDialog from '@/features/trade/contract/components/ContractOneClickCloseConfirmDialog'
import ContractRealizedPnlPopup from '@/features/trade/contract/components/ContractRealizedPnlPopup'
import { useContractOneClickCloseConfirm } from '@/features/trade/contract/hooks/useContractOneClickCloseConfirm'
import { getContractPortfolioDisplaySymbol } from '@/features/trade/contract/utils/contractPortfolioDisplaySymbol'
import { getContractOrderRowQuantityUnit } from '@/features/trade/contract/utils/quantityUnit'
import { useTradeContractQuantityUnit } from '@/features/trade/shared/context/TradeRealtimeContext'
import { lookupWhitelistConfig } from '@/features/trade/shared/utils/contractV2Whitelist'
import { setContractPortfolioFilterByCurrentSymbol } from '@/store/slices/userslices.js'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'
import Icon from '@/components/Icon'
import SwapIcon from '@/assets/icon/SwapIcon'
import { ArrowRightIcon } from '@/assets/icon'

const scaleUp = (size) => proportionalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

export default function ContractPortfolioSection({
    portfolio,
    quantityUnit,
    orderFormQuantityUnit = 'USDT',
    displaySymbol,
    availableBalance,
    balance,
}) {
    const { t } = useTranslation()
    const dispatch = useDispatch()
    const navigation = useNavigation()
    const toast = useToast()
    const { setContractOrderQuantityUnit } = useTradeContractQuantityUnit()
    const stopProfitDialogRef = useRef(null)
    const closePositionDialogRef = useRef(null)
    const adjustMarginDialogRef = useRef(null)
    const shareDialogRef = useRef(null)
    const oneClickCloseConfirmDialogRef = useRef(null)
    const realizedPnlDialogRef = useRef(null)
    const cancelOrderClickRef = useRef({})
    const filterByCurrentSymbol = useSelector(
        (state) => state.user.contractPortfolioFilterByCurrentSymbol ?? false,
    )
    const contractV2ConfigBySymbol = useSelector((state) => state.contractWsV2.configBySymbol)
    const { disableOneClickCloseConfirm, shouldConfirmOneClickClose } =
        useContractOneClickCloseConfirm()
        
    const userInfo = useSelector((state) => state.user.userInfo)
    const useMsxFeeFromPreference = Boolean(userInfo?.preference?.useMsxFee)
    const [useMsxFee, setUseMsxFee] = useState(useMsxFeeFromPreference)

    useEffect(() => {
        setUseMsxFee(Boolean(userInfo?.preference?.useMsxFee))
    }, [userInfo?.preference?.useMsxFee])

    const goOrderHistory = useCallback(() => {
        navigation.navigate('TradeOrders', { marketType: 'contract' })
    }, [navigation])

    const tabs = useMemo(
        () => [
            {
                key: 'positions',
                label: `${t('stonks_my_token')} (${portfolio.displayPositions.length})`,
            },
            {
                key: 'orders',
                label: `${t('ok_component_okline_trade_settings_show_order_line')} (${portfolio.orders.length})`,
            },
        ],
        [portfolio.displayPositions.length, portfolio.orders.length, t],
    )
    // 当前委托筛选
    const visibleOrders = useMemo(() => {
        if (!filterByCurrentSymbol) return portfolio.orders
        if (!displaySymbol) return []
        return portfolio.orders.filter(
            (item) => getContractPortfolioDisplaySymbol(item) === displaySymbol,
        )
    }, [displaySymbol, filterByCurrentSymbol, portfolio.orders])
    // 当前持仓筛选
    const visiblePositions = useMemo(() => {
        if (!filterByCurrentSymbol) return portfolio.displayPositions
        if (!displaySymbol) return []
        return portfolio.displayPositions.filter(
            (item) => getContractPortfolioDisplaySymbol(item) === displaySymbol,
        )
    }, [displaySymbol, filterByCurrentSymbol, portfolio.displayPositions])

    const portfolioFilterSlot = useMemo(
        () => (
            <View style={styles.filterRow}>
                <Checkbox
                    value="contract-portfolio-current-symbol"
                    size="sm"
                    isChecked={filterByCurrentSymbol}
                    onChange={(checked) => {
                        dispatch(setContractPortfolioFilterByCurrentSymbol(checked))
                    }}
                >
                    <CheckboxIndicator
                        className={
                            filterByCurrentSymbol
                                ? 'border-0 bg-[--color-text]'
                                : 'border border-[--color-icon-subtle] bg-[--bg-color]'
                        }
                    >
                        <CheckboxIcon as={CheckIcon} className="text-[--bg-color]" />
                    </CheckboxIndicator>
                    {/* <CheckboxIndicator className="border border-[--color-icon-subtle] bg-[--bg-color] rounded-none">
                        <CheckboxIcon as={CheckIcon} className="text-[--color-text]" />
                    </CheckboxIndicator> */}
                </Checkbox>
                <Pressable
                    onPress={() => {
                        dispatch(setContractPortfolioFilterByCurrentSymbol(!filterByCurrentSymbol))
                    }}
                    hitSlop={8}
                >
                    <AppText
                        className="text-[--color-text]"
                        style={styles.filterLabel}
                        fontFamily="medium"
                    >
                        {t('contract_portfolio_filter_current_symbol')}
                    </AppText>
                </Pressable>
            </View>
        ),
        [dispatch, filterByCurrentSymbol, t],
    )

    const handleOpenStopProfit = useCallback(
        (item) => {
            stopProfitDialogRef.current?.open(item, () => {
                portfolio.onPositionRefresh?.()
                portfolio.refreshOrders?.()
            })
        },
        [portfolio],
    )

    const handleOpenClosePosition = useCallback(
        (item) => {
            closePositionDialogRef.current?.open(item, () => {
                portfolio.onPositionRefresh?.()
            })
        },
        [portfolio],
    )

    const handleOpenShare = useCallback((item) => {
        shareDialogRef.current?.open({ ...item, type: 'futures' })
    }, [])

    const handleOpenRealizedPnl = useCallback((item) => {
        const detail = item?.realizedPnlDetail
        realizedPnlDialogRef.current?.open({
            realizedPnl: detail?.total,
            closeProfit: detail?.closePnl,
            fundingRate: detail?.fundingFee,
            fee: detail?.fee,
            // 未发生过部分平仓时隐藏“平仓收益”行
            hasPartialClose: !!detail?.hasPartialClose,
            unit: 'USDT',
        })
    }, [])

    const handleOpenAdjustMargin = useCallback(
        (item) => {
            adjustMarginDialogRef.current?.open(item, () => {
                portfolio.onPositionRefresh?.()
            })
        },
        [portfolio],
    )

    const handleCancelOrder = useCallback(
        async (item) => {
            const orderId = item?.id
            const now = Date.now()

            if (orderId && now - (cancelOrderClickRef.current[orderId] ?? 0) < 2000) {
                return
            }

            if (orderId) {
                cancelOrderClickRef.current[orderId] = now
            }

            try {
                const isV2 = !!lookupWhitelistConfig(contractV2ConfigBySymbol, item?.symbol)
                const res = await cancelStockContractOrder({ orderId }, { isV2 })
                if (res?.extra?.code !== 0) {
                    toast.show({
                        message: res?.extra?.msg,
                        type: 'warning',
                    })
                    return
                }
                toast.show({ message: t('stonks_order_cancelled_successfully'), type: 'success' })
                portfolio.refreshOrders?.()
            } catch (error) {
                console.error('[ContractPortfolioSection] cancel order failed:', error)
            }
        },
        [contractV2ConfigBySymbol, portfolio, t, toast],
    )

    const executeOneClickClosePosition = useCallback(
        async (item) => {
            const params = {
                symbol: item?.symbol,
                posId: item?.id,
                orderType: 2,
                openType: 2,
                side: item?.longFlag,
                vol: item?.nowVolTotal,
                coType: item?.coType,
                useMsxFee,
            }
            try {
                const isV2 = !!lookupWhitelistConfig(contractV2ConfigBySymbol, item?.symbol)
                const res = await createStockContractOrder(params, { isV2 })
                if (res?.extra?.code !== 0) {
                    toast.show({
                        message: res?.extra?.msg,
                    })
                    return
                }
                toast.show({
                    message: t('stonks_closing_successful'),
                    type: 'success',
                })
                portfolio.onPositionRefresh?.()
            } catch (error) {
                console.error('[ContractPortfolioSection] one click close failed:', error)
            }
        },
        [contractV2ConfigBySymbol, portfolio, t, toast],
    )

    const handleOneClickClosePosition = useCallback(
        async (item) => {
            const shouldConfirm = await shouldConfirmOneClickClose()
            if (!shouldConfirm) {
                await executeOneClickClosePosition(item)
                return
            }

            oneClickCloseConfirmDialogRef.current?.open(() => {
                void executeOneClickClosePosition(item)
            })
        },
        [executeOneClickClosePosition, shouldConfirmOneClickClose],
    )

    const handleTogglePositionQtyUnit = useCallback(() => {
        // 持仓区只切换“模式”，具体币种单位由当前页面和各持仓自身决定。
        const nextUnit = orderFormQuantityUnit === 'USDT' ? quantityUnit : 'USDT'
        if (!nextUnit || nextUnit === orderFormQuantityUnit) return
        setContractOrderQuantityUnit?.(nextUnit)
    }, [orderFormQuantityUnit, quantityUnit, setContractOrderQuantityUnit])

    return (
        <>
            <TradeBottomTabs
                tabs={tabs}
                activeKey={portfolio.activeTab}
                onChange={portfolio.setActiveTab}
                belowTabs={portfolioFilterSlot}
                rightAction={
                    <Pressable onPress={goOrderHistory} hitSlop={8}>
                        <HistoryIcon size={scaleUp(22)} />
                    </Pressable>
                }
                renderContent={(key) =>
                    key === 'orders' ? (
                        <ListWrap>
                            {visibleOrders.length ? (
                                visibleOrders.map((item, index) => (
                                    <OrderCard
                                        key={item.id || item.orderId || index}
                                        item={item}
                                        isLastItem={index === visibleOrders.length - 1}
                                        orderFormQuantityUnit={orderFormQuantityUnit}
                                        onCancel={handleCancelOrder}
                                    />
                                ))
                            ) : (
                                <EmptyText text={t('stonks_new_rwa_no_commission_order')} />
                            )}
                        </ListWrap>
                    ) : (
                        <ListWrap>
                            {visiblePositions.length ? (
                                visiblePositions.map((item, index) => (
                                    <PositionCard
                                        key={item.posNo || item.id || index}
                                        item={item}
                                        isLastChildern={index === visiblePositions.length - 1}
                                        orderFormQuantityUnit={orderFormQuantityUnit}
                                        displaySymbol={displaySymbol}
                                        onTogglePositionQtyUnit={handleTogglePositionQtyUnit}
                                        onOpenStopProfit={handleOpenStopProfit}
                                        onOpenClosePosition={handleOpenClosePosition}
                                        onOneClickClosePosition={handleOneClickClosePosition}
                                        onOpenAdjustMargin={handleOpenAdjustMargin}
                                        onShare={handleOpenShare}
                                        onOpenRealizedPnl={handleOpenRealizedPnl}
                                    />
                                ))
                            ) : (
                                <EmptyText text={t('stonks_no_positions')} />
                            )}
                        </ListWrap>
                    )
                }
            />
            <ContractStopProfitDialog ref={stopProfitDialogRef} />
            <ContractClosePositionDialog ref={closePositionDialogRef} />
            <ContractAdjustMarginDialog
                ref={adjustMarginDialogRef}
                availableBalance={availableBalance}
                balance={balance}
            />
            <ContractOneClickCloseConfirmDialog
                ref={oneClickCloseConfirmDialogRef}
                onDisableConfirm={disableOneClickCloseConfirm}
            />
            <ContractRealizedPnlPopup ref={realizedPnlDialogRef} />
            <ShareModal ref={shareDialogRef} />
        </>
    )
}

function ListWrap({ children }) {
    return <View style={styles.listWrap}>{children}</View>
}

function getPnlColorClass(value) {
    const num = parseFloat(value)
    if (isNaN(num) || num === 0) return 'text-[--color-text]'
    return num > 0 ? 'text-[--color-text-up]' : 'text-[--color-text-down]'
}

function formatPnl(value) {
    if (value === undefined || value === null || value === '') return '--'
    const num = parseFloat(value)
    if (isNaN(num)) return '--'
    const abs = Math.abs(num).toFixed(2)
    if (num < 0) return `-$${abs}`
    return `$${abs}`
}

function formatRate(value) {
    if (value === undefined || value === null || value === '') return '--'
    const num = parseFloat(value)
    if (isNaN(num)) return '--'
    const abs = Math.abs(num).toFixed(2)
    if (num < 0) return `-${abs}%`
    return `${abs}%`
}

const PositionCard = React.memo(
    function PositionCard({
        item,
        orderFormQuantityUnit,
        isLastChildern,
        onTogglePositionQtyUnit,
        onOpenStopProfit,
        onOpenClosePosition,
        onOneClickClosePosition,
        onOpenAdjustMargin,
        onShare,
        onOpenRealizedPnl,
    }) {
        const { t } = useTranslation()
        // 进入币种模式后，每条持仓都按自己的 coType/symbol 展示单位，而不是复用当前交易对。
        const positionQtyUnit = getContractOrderRowQuantityUnit(orderFormQuantityUnit, item)
        const positionQtyValue =
            orderFormQuantityUnit === 'USDT'
                ? item.nowAmtTotal != null && item.nowAmtTotal !== ''
                    ? truncateDecimals(item.nowAmtTotal, 2)
                    : '--'
                : item.nowVolTotal || '--'

        return (
            <View>
                <ContractInfoHeader
                    position={item}
                    style={styles.cardHeader}
                    rightContent={
                        <Pressable hitSlop={8} onPress={() => onShare?.(item)}>
                            <ShareIcon size={scaleUp(16)} />
                        </Pressable>
                    }
                />

                <View className="flex-col" style={styles.cardGap}>
                    <View>
                        <TwoColRow
                            leftLabel={t('stonks_unrealized_pnl')}
                            leftValue={formatPnl(item.pnl)}
                            leftValueClass={getPnlColorClass(item.pnl)}
                            rightLabel={t('stonks_share_modal_rate')}
                            rightValue={formatRate(item.rateReturn)}
                            rightValueClass={getPnlColorClass(item.rateReturn)}
                            highlight
                        />
                    </View>
                    <View>
                        <TwoColRow
                            leftLabelNode={
                                <View style={styles.metaLabelRow}>
                                    <AppText
                                        className="text-[--color-text-subtle]"
                                        style={styles.metaText}
                                    >
                                        {`${t('trade_contract_position_quantity')}(${positionQtyUnit})`}
                                    </AppText>
                                    <Pressable hitSlop={6} onPress={onTogglePositionQtyUnit}>
                                        <SwapIcon size={scaleUp(16)} />
                                    </Pressable>
                                </View>
                            }
                            leftValue={positionQtyValue}
                            rightLabel={t('stonks_margin')}
                            rightValueNode={
                                <View style={styles.marginValueWrap}>
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.valueText}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {item.posMargin != null && item.posMargin !== ''
                                            ? `$${formatNumberWithCommasFixed2(item.posMargin, '0.00', 2)}`
                                            : '--'}
                                    </AppText>
                                    {item.marginMode === 2 && (
                                        <Pressable
                                            style={styles.marginAddButton}
                                            onPress={() => onOpenAdjustMargin?.(item)}
                                            hitSlop={6}
                                        >
                                            <DepositIcon size={scaleUp(16)} />
                                        </Pressable>
                                    )}
                                </View>
                            }
                        />
                    </View>
                    <View>
                        <TwoColRow
                            leftLabel={t('stonks_opening_prices')}
                            leftValue={item.avgPrice || '--'}
                            rightLabel={t('stonks_mark_price')}
                            rightValue={item.markPrice || '--'}
                        />
                    </View>
                    <View>
                        <TwoColRow
                            leftLabel={t('trade_contract_margin_ratio')}
                            leftValue={`${item.marginRate}%` || '--'}
                            rightLabel={t('stonks_liquidation_price')}
                            rightValue={item.liqPrice || '--'}
                        />
                    </View>
                    <View
                        style={styles.profitContent}
                        className="border-[--color-border-line-disable]"
                    >
                        {/* <TwoColRow
                            leftLabel={t('trade_contract_position_tp_sl')}
                            leftValueNode={
                                <View style={styles.tpslValueWrap}>
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.valueText}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {Number(item.profitPrice) || '--'}/
                                        {Number(item.lossPrice) || '--'}
                                    </AppText>
                                    <Pressable
                                        style={styles.tpslButton}
                                        onPress={() => onOpenStopProfit?.(item)}
                                        hitSlop={6}
                                    >
                                        <Icon
                                            size={scaleUp(20)}
                                            color="--color-text"
                                            icon="&#xe630;"
                                        />
                                    </Pressable>
                                </View>
                            }
                        /> */}
                        <View className="flex-row items-center">
                            <AppText className="text-[--color-text]" style={styles.profitValue}>
                                {t('stonks_realized_pnl')}
                            </AppText>
                            <AppText
                                className={`ml-auto ${getPnlColorClass(item.realizedPnlDetail?.total)}`}
                                style={styles.profitValue}
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                {formatPnl(item.realizedPnlDetail?.total)}
                            </AppText>
                            <Pressable hitSlop={6} onPress={() => onOpenRealizedPnl?.(item)}>
                                <ArrowRightIcon size={scaleUp(16)} />
                            </Pressable>
                        </View>

                        <View className="flex-row">
                            <AppText className="text-[--color-text]" style={styles.profitValue}>
                                {t('trade_contract_position_tp_sl')}
                            </AppText>

                            <AppText
                                className="text-[--color-text] ml-auto"
                                style={styles.profitValue}
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                {Number(item.profitPrice) || '--'}/{Number(item.lossPrice) || '--'}
                            </AppText>
                            <Pressable
                                style={styles.tpslButton}
                                onPress={() => onOpenStopProfit?.(item)}
                                hitSlop={6}
                            >
                                <Icon
                                    size={scaleUp(16)}
                                    className="text-[--color-text-subtle]"
                                    icon="&#xe630;"
                                />
                            </Pressable>
                        </View>
                    </View>
                </View>

                <View style={styles.buttonRow}>
                    <GhostButton
                        text={t('trade_contract_tp_sl')}
                        onPress={() => onOpenStopProfit?.(item)}
                    />
                    <GhostButton
                        text={t('trade_stop_order_chart_tp_sl_hover_close')}
                        onPress={() => onOpenClosePosition?.(item)}
                    />
                    <GhostButton
                        text={t('stonks_oneClick_close')}
                        onPress={() => onOneClickClosePosition?.(item)}
                    />
                </View>
                {/* 需要下划线 */}
                <View
                    className="h-[1] bg-[--color-border-line]"
                    style={styles.cardUnderline}
                ></View>
                {/* {!isLastChildern && (
                    <View
                        className="h-[1] bg-[--color-border-line]"
                        style={styles.cardUnderline}
                    ></View>
                )} */}
            </View>
        )
    },
    (prev, next) =>
        prev.item.markPrice === next.item.markPrice &&
        prev.item.pnl === next.item.pnl &&
        prev.item.rateReturn === next.item.rateReturn &&
        prev.item.nowVolTotal === next.item.nowVolTotal &&
        prev.item.nowAmtTotal === next.item.nowAmtTotal &&
        prev.item.profitPrice === next.item.profitPrice &&
        prev.item.posMargin === next.item.posMargin &&
        prev.item.lossPrice === next.item.lossPrice &&
        prev.item.realizedPnlDetail?.total === next.item.realizedPnlDetail?.total &&
        prev.orderFormQuantityUnit === next.orderFormQuantityUnit,
)

function OrderInfoRow({ label, value }) {
    return (
        <View style={styles.orderInfoRow}>
            <AppText
                className="text-[--color-text-subtle]"
                style={styles.valueText}
                fontFamily="medium"
            >
                {label}
            </AppText>
            <AppText
                className="text-[--color-text]"
                style={styles.valueText}
                fontFamily="medium"
                useFontForAllLanguages
            >
                {value || '--'}
            </AppText>
        </View>
    )
}

const OrderCard = React.memo(function OrderCard({
    item,
    isLastItem,
    orderFormQuantityUnit,
    onCancel,
}) {
    const { t, i18n } = useTranslation()
    const qtyDisplayUnit = getContractOrderRowQuantityUnit(orderFormQuantityUnit, item)
    const positionSep = i18n.language?.startsWith('en') ? ' ' : ''
    const positionLabel = `${item.openFlag === 1 ? t('stonks_open') : t('stonks_close')}${positionSep}${item.longFlag === 1 ? t('stonks_open_long') : t('stonks_open_short')}`
    const directionTagClassName =
        item.openFlag === 1
            ? item.longFlag === 1
                ? 'bg-[--color-text-up]'
                : 'bg-[--color-text-down]'
            : item.longFlag === 1
              ? 'bg-[--color-text-down]'
              : 'bg-[--color-text-up]'

    return (
        <View>
            <ContractInfoHeader
                position={item}
                style={styles.cardHeader}
                label={positionLabel}
                directionTagClassName={directionTagClassName}
                rightContent={
                    <Pressable
                        style={styles.cancelButton}
                        className="bg-[--color-background-primary100]"
                        onPress={() => onCancel?.(item)}
                        hitSlop={8}
                    >
                        <AppText
                            className="text-[--color-text]"
                            style={styles.valueText}
                            fontFamily="medium"
                        >
                            {t('stonks_cancelled_order')}
                        </AppText>
                    </Pressable>
                }
            />
            <View style={styles.orderInfoGap}>
                <OrderInfoRow label={t('swaptrade_home_txs_price')} value={item.price} />
                <OrderInfoRow
                    label={`${t('stonks_filled_quantity')} (${qtyDisplayUnit})`}
                    value={
                        orderFormQuantityUnit === 'USDT'
                            ? item.filledAmount === '0'
                                ? '--'
                                : item.filledAmount
                            : item.filledVol === '0'
                              ? '--'
                              : item.filledVol
                    }
                />
                <OrderInfoRow
                    label={`${t('ok_component_okline_onchart_tooltip_order_quantity')} (${qtyDisplayUnit})`}
                    value={orderFormQuantityUnit === 'USDT' ? item.amtTotal : item.vol}
                />
                <OrderInfoRow
                    label={t('swaptrade_home_txs_time')}
                    value={formatTimestamp(item.ctime)}
                />
            </View>
            {!isLastItem && (
                <View className="h-[1px] bg-[--color-border-line]" style={styles.cardUnderline} />
            )}
        </View>
    )
})

function TwoColRow({
    leftLabel,
    leftLabelNode,
    leftValue,
    rightLabel,
    rightLabelNode,
    rightValue,
    leftValueNode,
    rightValueNode,
    highlight = false,
    leftValueClass,
    rightValueClass,
}) {
    const defaultClass = highlight ? 'text-[--color-text-up]' : 'text-[--color-text]'
    const leftClass = leftValueClass || defaultClass
    const rightClass = rightValueClass || defaultClass
    return (
        <>
            <View style={styles.metaRow}>
                <View style={styles.metaColLeft}>
                    {leftLabelNode ||
                        (leftLabel != null && (
                            <AppText className="text-[--color-text-subtle]" style={styles.metaText}>
                                {leftLabel}
                            </AppText>
                        ))}
                </View>
                <View style={styles.metaColRight}>
                    {rightLabelNode ||
                        (rightLabel != null && (
                            <AppText className="text-[--color-text-subtle]" style={styles.metaText}>
                                {rightLabel}
                            </AppText>
                        ))}
                </View>
            </View>
            <View style={styles.valueRow}>
                {leftValueNode || (
                    <AppText
                        className={leftClass}
                        style={highlight ? styles.valueStrong : styles.valueText}
                        fontFamily="medium"
                        useFontForAllLanguages
                    >
                        {leftValue}
                    </AppText>
                )}
                {rightValueNode || (
                    <AppText
                        className={rightClass}
                        style={[
                            highlight ? styles.valueStrong : styles.valueText,
                            styles.valueRight,
                        ]}
                        fontFamily="medium"
                        useFontForAllLanguages
                    >
                        {rightValue}
                    </AppText>
                )}
            </View>
        </>
    )
}

function GhostButton({ text, onPress }) {
    return (
        <Pressable
            style={styles.ghostButton}
            className="bg-[--color-background-primary100]"
            onPress={onPress}
        >
            <AppText
                className="text-[--color-text]"
                style={styles.ghostButtonText}
                fontFamily="medium"
            >
                {text}
            </AppText>
        </Pressable>
    )
}

function EmptyText({ text }) {
    return (
        <View style={styles.emptyWrap}>
            <NoDataIcon size={108} fill={''} />
            <AppText
                className="text-[--color-text-subtle] text-center"
                style={styles.emptyText}
                fontFamily="regular"
            >
                {text}
            </AppText>
        </View>
    )
}

const styles = StyleSheet.create({
    listWrap: {
        paddingHorizontal: scaleUp(16),
    },
    filterRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scaleUp(6),
    },
    filterLabel: {
        fontSize: scaleUpFont(12),
    },
    card: {
        borderRadius: scaleUp(16),
        marginBottom: scaleUp(10),
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: scaleUp(12),
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scaleUp(8),
        flexWrap: 'wrap',
    },
    orderInfoGap: {
        gap: scaleUp(10),
    },
    orderInfoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    cardGap: {
        gap: scaleUp(10),
    },
    cardUnderline: {
        marginTop: scaleUp(20),
        marginBottom: scaleUp(20),
    },
    symbolText: {
        fontSize: scaleUpFont(16),
    },
    tag: {
        borderRadius: scaleUp(4),
        paddingHorizontal: scaleUp(4),
        paddingVertical: scaleUp(1),
    },
    tagText: {
        fontSize: scaleUpFont(12),
    },
    metaRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingTop: scaleUp(4),
    },
    metaColLeft: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
    },
    metaColRight: {
        flex: 1,
        alignItems: 'flex-end',
    },
    metaLabelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scaleUp(4),
    },
    valueRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingTop: scaleUp(4),
    },
    metaText: {
        fontSize: scaleUpFont(12),
    },
    valueText: {
        fontSize: scaleUpFont(14),
    },
    valueStrong: {
        fontSize: scaleUpFont(16),
    },
    valueRight: {
        textAlign: 'right',
    },
    marginValueWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scaleUp(8),
    },
    marginAddButton: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    tpslValueWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scaleUp(6),
    },
    tpslButton: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonRow: {
        flexDirection: 'row',
        gap: scaleUp(14),
        marginTop: scaleUp(12),
    },
    ghostButton: {
        flex: 1,
        borderRadius: scaleUp(8),
        paddingVertical: scaleUp(12),
        alignItems: 'center',
        justifyContent: 'center',
    },
    ghostButtonText: {
        fontSize: scaleUpFont(14),
        fontWeight: 500,
    },
    emptyWrap: {
        paddingVertical: scaleUp(45),
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyText: {
        fontSize: scaleUpFont(13),
        marginTop: scaleUp(20),
    },
    cancelButton: {
        borderRadius: scaleUp(4),
        paddingHorizontal: scaleUp(12),
        paddingVertical: scaleUp(2),
        alignItems: 'center',
        justifyContent: 'center',
    },
    profitContent: {
        borderWidth: 1,
        paddingHorizontal: scaleUp(12),
        paddingVertical: scaleUp(8),
        gap: scaleUp(4),
        borderRadius: scaleUp(8),
    },
    profitValue: {
        fontSize: scaleUp(12),
    },
})
