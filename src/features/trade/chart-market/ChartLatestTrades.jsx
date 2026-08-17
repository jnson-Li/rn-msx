import React, { memo, useMemo } from 'react'
import { StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppText from '@/components/AppText'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const scaleUp = (n) => proportionalScale(n)
const scaleUpV = (n) => proportionalVerticalScale(n)
const scaleUpFont = (n) => proportionalFontScale(n)

const VISIBLE_ROWS = 50
const PLACEHOLDER_TRADE = {
    time: '--',
    side: '',
    sideLabel: '--',
    price: '--',
    quantity: '--',
}

const TradeRow = memo(function TradeRow({ time, side, price, quantity, sideLabel }) {
    const sideClass =
        side === 'buy'
            ? 'text-[--color-text-up]'
            : side === 'sell'
              ? 'text-[--color-text-down]'
              : 'text-[--color-text]'
    return (
        <View style={styles.row}>
            <AppText
                className="text-[--color-text]"
                style={styles.cellTime}
                useFontForAllLanguages
            >
                {time}
            </AppText>
            <AppText
                className={sideClass}
                style={styles.cellSide}
            >
                {sideLabel}
            </AppText>
            <AppText
                className="text-[--color-text]"
                style={styles.cellPrice}
                useFontForAllLanguages
            >
                {price}
            </AppText>
            <AppText
                className="text-[--color-text]"
                style={styles.cellQty}
                useFontForAllLanguages
            >
                {quantity}
            </AppText>
        </View>
    )
})

/**
 * K 线行情页最新成交列表（时间 / 方向 / 价格 / 数量），对齐 Figma 19625:54345。
 * 不做内嵌 ScrollView，由父级行情 ScrollView 统一滚动。
 */
function ChartLatestTrades({
    trades = [],
    quoteUnit = 'USDT',
    baseUnit = '',
    pricePrecision = 2,
}) {
    const { t } = useTranslation()

    const formatPrice = (value) => {
        const n = Number(value)
        if (!Number.isFinite(n)) return String(value ?? '--')
        return n.toLocaleString('en-US', {
            minimumFractionDigits: pricePrecision,
            maximumFractionDigits: pricePrecision,
        })
    }

    const displayTrades = useMemo(() => {
        const list = Array.isArray(trades) ? trades.slice(0, VISIBLE_ROWS) : []
        if (list.length >= VISIBLE_ROWS) return list
        return list.concat(Array.from({ length: VISIBLE_ROWS - list.length }, () => null))
    }, [trades])

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <AppText
                    className="text-[--color-text-weak]"
                    style={styles.cellTime}
                >
                    {t('commonall_text_title_time')}
                </AppText>
                <AppText
                    className="text-[--color-text-weak]"
                    style={styles.cellSide}
                >
                    {t('stonks_chart_trades_direction')}
                </AppText>
                <AppText
                    className="text-[--color-text-weak]"
                    style={styles.cellPrice}
                >
                    {`${t('commonall_enterfield_title_price')}(${quoteUnit})`}
                </AppText>
                <AppText
                    className="text-[--color-text-weak]"
                    style={styles.cellQty}
                >
                    {baseUnit
                        ? `${t('commonall_enterfield_text_quantity')}(${baseUnit})`
                        : t('commonall_enterfield_text_quantity')}
                </AppText>
            </View>

            <View style={styles.list}>
                {displayTrades.map((item, index) => {
                    if (!item) {
                        return (
                            <TradeRow
                                key={`pad-${index}`}
                                time={PLACEHOLDER_TRADE.time}
                                side={PLACEHOLDER_TRADE.side}
                                sideLabel={PLACEHOLDER_TRADE.sideLabel}
                                price={PLACEHOLDER_TRADE.price}
                                quantity={PLACEHOLDER_TRADE.quantity}
                            />
                        )
                    }
                    const side = item.side === 'buy' || item.side === 'sell' ? item.side : ''
                    return (
                        <TradeRow
                            key={
                                item.id ??
                                `${item.ts ?? index}-${item.price}-${item.quantity}-${side}`
                            }
                            time={item.time ?? '--'}
                            side={side}
                            sideLabel={
                                side === 'sell'
                                    ? t('swaptrade_home_txs_sell')
                                    : side === 'buy'
                                      ? t('swaptrade_home_txs_buy')
                                      : '--'
                            }
                            price={formatPrice(item.price)}
                            quantity={
                                item.quantity != null && item.quantity !== ''
                                    ? String(item.quantity)
                                    : '--'
                            }
                        />
                    )
                })}
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: scaleUp(20),
        paddingTop: scaleUpV(8),
        paddingBottom: scaleUpV(16),
        gap: scaleUpV(8),
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    list: {
        gap: scaleUpV(8),
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
    },
    cellTime: {
        width: scaleUp(60),
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
        textAlign: 'left',
    },
    cellSide: {
        width: scaleUp(60),
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
        textAlign: 'left',
    },
    cellPrice: {
        width: scaleUp(80),
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
        textAlign: 'left',
    },
    cellQty: {
        width: scaleUp(80),
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
        textAlign: 'right',
    },
})

export default memo(ChartLatestTrades)
