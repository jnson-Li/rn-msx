import React, { useCallback, useMemo, useRef } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppText from '@/components/AppText'
import TradeBottomTabs from '@/features/trade/shared/components/TradeBottomTabs'
import TradePerpetualBadge from '@/features/trade/shared/components/TradePerpetualBadge'
import ContractStopProfitDialog from '@/features/trade/contract/components/ContractStopProfitDialog'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

export default function ContractPortfolioSection({ portfolio, quantityUnit, displaySymbol }) {
    const { t } = useTranslation()
    const stopProfitDialogRef = useRef(null)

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

    const handleOpenStopProfit = useCallback(
        (item) => {
            stopProfitDialogRef.current?.open(item, () => {
                portfolio.onPositionRefresh?.()
            })
        },
        [portfolio],
    )

    return (
        <>
            <TradeBottomTabs
                tabs={tabs}
                activeKey={portfolio.activeTab}
                onChange={portfolio.setActiveTab}
                renderContent={(key) =>
                    key === 'orders' ? (
                        <ListWrap>
                            {portfolio.orders.length ? (
                                portfolio.orders.map((item, index) => (
                                    <OrderCard key={item.id || item.orderId || index} item={item} />
                                ))
                            ) : (
                                <EmptyText text={t('ok_component_empty_no_data')} />
                            )}
                        </ListWrap>
                    ) : (
                        <ListWrap>
                            {portfolio.displayPositions.length ? (
                                portfolio.displayPositions.map((item, index) => (
                                    <PositionCard
                                        key={item.posNo || item.id || index}
                                        item={item}
                                        isLastChildern={index === portfolio.displayPositions.length - 1}
                                        quantityUnit={quantityUnit}
                                        displaySymbol={displaySymbol}
                                        onOpenStopProfit={handleOpenStopProfit}
                                    />
                                ))
                            ) : (
                                <EmptyText text={t('ok_component_empty_no_data')} />
                            )}
                        </ListWrap>
                    )
                }
            />
            <ContractStopProfitDialog ref={stopProfitDialogRef} />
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
    function PositionCard({ item, quantityUnit, isLastChildern, onOpenStopProfit }) {
        return (
            <View>
                <View style={styles.cardHeader}>
                    <View style={styles.headerLeft}>
                        <Tag
                            text={item.longFlag === 1 ? '开多' : '开空'}
                            className={
                                item.longFlag === 1
                                    ? 'bg-[--color-text-up]'
                                    : 'bg-[--color-text-down]'
                            }
                        />
                        <AppText
                            className="text-[--color-text]"
                            style={styles.symbolText}
                            fontFamily="medium"
                        >
                            {item.coType === 1 ? item.symbol + 'USDT' : item.symbol}
                        </AppText>
                        <TradePerpetualBadge />
                        <Tag
                            text={`${item.marginMode === 1 ? '全仓' : '逐仓'}${item.leverage || 1}X`}
                            className={
                                item.longFlag === 1
                                    ? 'bg-[--color-bg-green-t12]'
                                    : 'bg-[--color-bg-orange-t12]'
                            }
                            textClassName={
                                item.longFlag === 1
                                    ? 'text-[--color-text-up]'
                                    : 'text-[--color-text-down]'
                            }
                        />
                    </View>
                </View>

                <View className="flex-col" style={styles.cardGap}>
                    <View>
                        <TwoColRow
                            leftLabel="未实现盈亏"
                            leftValue={formatPnl(item.pnl)}
                            leftValueClass={getPnlColorClass(item.pnl)}
                            rightLabel="收益率"
                            rightValue={formatRate(item.rateReturn)}
                            rightValueClass={getPnlColorClass(item.rateReturn)}
                            highlight
                        />
                    </View>
                    <View>
                        <TwoColRow
                            leftLabel={`持仓数量(${quantityUnit || '--'})`}
                            leftValue={item.nowVolTotal || '--'}
                            rightLabel="保证金"
                            rightValue={item.posMargin || '--'}
                        />
                    </View>
                    <View>
                        <TwoColRow
                            leftLabel="开仓价格"
                            leftValue={item.avgPrice || '--'}
                            rightLabel="标记价格"
                            rightValue={item.markPrice || '--'}
                        />
                    </View>
                    <View>
                        <TwoColRow
                            leftLabel="保证金比率"
                            leftValue={item.holdMarginRate || '--'}
                            rightLabel="强平价格"
                            rightValue={item.liqPrice || '--'}
                        />
                    </View>
                </View>

                <View style={styles.buttonRow}>
                    <GhostButton text="止盈止损" onPress={() => onOpenStopProfit?.(item)} />
                    <GhostButton text="平仓" />
                    <GhostButton text="一键平仓" />
                </View>
                {!isLastChildern && (
                    <View
                        className="h-[1] bg-[--color-border-line]"
                        style={styles.cardUnderline}
                    ></View>
                )}
            </View>
        )
    },
    (prev, next) =>
        prev.item.markPrice === next.item.markPrice &&
        prev.item.pnl === next.item.pnl &&
        prev.item.rateReturn === next.item.rateReturn &&
        prev.item.nowVolTotal === next.item.nowVolTotal &&
        prev.quantityUnit === next.quantityUnit,
)

const OrderCard = React.memo(function OrderCard({ item }) {
    return (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <View style={styles.headerLeft}>
                    <Tag
                        text={`${item.openFlag === 1 ? '开' : '平'}${item.longFlag === 1 ? '多' : '空'}`}
                        className={
                            item.longFlag === 1 ? 'bg-[--color-text-up]' : 'bg-[--color-text-down]'
                        }
                    />
                    <AppText
                        className="text-[--color-text]"
                        style={styles.symbolText}
                        fontFamily="medium"
                    >
                        {item.symbol}
                    </AppText>
                    <TradePerpetualBadge />
                </View>
            </View>

            <TwoColRow
                leftLabel="价格"
                leftValue={item.price || '--'}
                rightLabel="数量"
                rightValue={item.vol || '--'}
            />
            <TwoColRow
                leftLabel="保证金"
                leftValue={item.orderMargin || '--'}
                rightLabel="触发条件"
                rightValue={item.triggerType === 1 ? '--' : item.price || '--'}
            />

            <View style={styles.buttonRow}>
                <GhostButton text="撤单" />
            </View>
        </View>
    )
})

function TwoColRow({
    leftLabel,
    leftValue,
    rightLabel,
    rightValue,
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
                <AppText className="text-[--color-text-subtle]" style={styles.metaText}>
                    {leftLabel}
                </AppText>
                <AppText className="text-[--color-text-subtle]" style={styles.metaText}>
                    {rightLabel}
                </AppText>
            </View>
            <View style={styles.valueRow}>
                <AppText
                    className={leftClass}
                    style={highlight ? styles.valueStrong : styles.valueText}
                    fontFamily="medium"
                    useFontForAllLanguages
                >
                    {leftValue}
                </AppText>
                <AppText
                    className={rightClass}
                    style={[highlight ? styles.valueStrong : styles.valueText, styles.valueRight]}
                    fontFamily="medium"
                    useFontForAllLanguages
                >
                    {rightValue}
                </AppText>
            </View>
        </>
    )
}

function Tag({ text, className, textClassName = 'text-[#fff]' }) {
    return (
        <View style={styles.tag} className={className}>
            <AppText className={textClassName} style={styles.tagText} fontFamily="medium">
                {text}
            </AppText>
        </View>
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
            <AppText className="text-[--color-text-subtle]" style={styles.metaText}>
                {text}
            </AppText>
        </View>
    )
}

const styles = StyleSheet.create({
    listWrap: {
        paddingHorizontal: scaleUp(16),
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
        paddingVertical: scaleUp(24),
        alignItems: 'center',
    },
})
