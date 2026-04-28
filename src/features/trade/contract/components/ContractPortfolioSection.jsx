import React, { useMemo } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppText from '@/components/AppText'
import TradeBottomTabs from '@/features/trade/shared/components/TradeBottomTabs'
import TradePerpetualBadge from '@/features/trade/shared/components/TradePerpetualBadge'
import { useContractPortfolioState } from '@/features/trade/contract/hooks/useContractPortfolioState'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

export default function ContractPortfolioSection({ quantityUnit }) {
    const { t } = useTranslation()
    const portfolio = useContractPortfolioState()

    const tabs = useMemo(
        () => [
            {
                key: 'positions',
                label: `${t('stonks_my_token')} (${portfolio.positions.length})`,
            },
            {
                key: 'orders',
                label: `${t('ok_component_okline_trade_settings_show_order_line')} (${portfolio.orders.length})`,
            },
        ],
        [portfolio.orders.length, portfolio.positions.length, t],
    )

    return (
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
                        {portfolio.positions.length ? (
                            portfolio.positions.map((item, index) => (
                                <PositionCard
                                    key={item.posNo || item.id || index}
                                    item={item}
                                    quantityUnit={quantityUnit}
                                />
                            ))
                        ) : (
                            <EmptyText text={t('ok_component_empty_no_data')} />
                        )}
                    </ListWrap>
                )
            }
        />
    )
}

function ListWrap({ children }) {
    return <View style={styles.listWrap}>{children}</View>
}

function PositionCard({ item, quantityUnit }) {
    return (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <View style={styles.headerLeft}>
                    <Tag
                        text={item.longFlag === 1 ? '开多' : '开空'}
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

            <TwoColRow
                leftLabel="未实现盈亏"
                leftValue={item.pnl ? `$${item.pnl}` : '--'}
                rightLabel="收益率"
                rightValue={item.rateReturn ? `${item.rateReturn}%` : '--'}
                highlight
            />
            <TwoColRow
                leftLabel={`持仓数量(${quantityUnit || '--'})`}
                leftValue={item.nowVolTotal || '--'}
                rightLabel="保证金"
                rightValue={item.posMargin || '--'}
            />
            <TwoColRow
                leftLabel="开仓价格"
                leftValue={item.avgPrice || '--'}
                rightLabel="标记价格"
                rightValue={item.markPrice || '--'}
            />
            <TwoColRow
                leftLabel="保证金比率"
                leftValue={item.holdMarginRate || '--'}
                rightLabel="强平价格"
                rightValue={item.liqPrice || '--'}
            />

            <View style={styles.buttonRow}>
                <GhostButton text="止盈止损" />
                <GhostButton text="平仓" />
                <GhostButton text="一键平仓" />
            </View>
            <View className="h-[1] py-[20px]"></View>
        </View>
    )
}

function OrderCard({ item }) {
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
}

function TwoColRow({ leftLabel, leftValue, rightLabel, rightValue, highlight = false }) {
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
                    className={highlight ? 'text-[--color-text-up]' : 'text-[--color-text]'}
                    style={highlight ? styles.valueStrong : styles.valueText}
                    fontFamily="medium"
                    useFontForAllLanguages
                >
                    {leftValue}
                </AppText>
                <AppText
                    className={highlight ? 'text-[--color-text-up]' : 'text-[--color-text]'}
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

function GhostButton({ text }) {
    return (
        <Pressable style={styles.ghostButton} className="bg-[--color-background-primary100]">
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
        // paddingTop: scaleUp(20),
        // paddingBottom: scaleUp(20),
    },
    card: {
        // padding: scaleUp(12),
        borderRadius: scaleUp(16),
        marginBottom: scaleUp(10),
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: scaleUp(10),
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scaleUp(8),
        flexWrap: 'wrap',
    },
    symbolText: {
        fontSize: scaleUpFont(16),
    },
    tag: {
        borderRadius: scaleUp(4),
        paddingHorizontal: scaleUp(6),
        paddingVertical: scaleUp(2),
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
        gap: scaleUp(8),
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
    },
    emptyWrap: {
        paddingVertical: scaleUp(24),
        alignItems: 'center',
    },
})
