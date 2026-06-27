import React from 'react'
import { View, StyleSheet, Dimensions, Pressable, Image, Platform } from 'react-native'
import { useSelector } from 'react-redux'
import DashedUnderlineText from '@/views/home/components/DashedUnderlineText'
import AppText from '@/components/AppText'
import { useTranslation } from 'react-i18next'
import Blurred3DBadge from '@/components/Blurred3DImage'
import { jsTheme } from '@/theme/jstheme'
import navigation from '@/navigation/navigation'
import { formatNumberWithCommasFixed2 } from '@/utils/utils.js'
import USDTICON from '@/assets/images/chain-logo/USDT.png'
import { proportStyles } from '@/styles/proportStyles'
import BigNumber from 'bignumber.js'
import ShareIcon from '@/assets/icon/trade/ShareIcon'
import SwapIcon from '@/assets/icon/SwapIcon'
import {
    CONTRACT_QUANTITY_DISPLAY_MODES,
    getContractOrderRowQuantityUnit,
} from '@/features/trade/contract/utils/quantityUnit'
import { useTradeContractQuantityUnit } from '@/features/trade/shared/context/TradeRealtimeContext'
import { proportionalScale } from '@/utils/size-matters'
import { buildContractDetailsRouteParams } from '@/features/trade/shared/utils/contractDetailsRoute'
import { navigateToStonks100Chart } from '@/utils/rwaSpotChartNav'
const screenHeight = Dimensions.get('window').height
const scaleUp = (size) => proportionalScale(size)

/** 美元总价值 ≤0 或绝对值小于 epsilon 视为接近 0；此时把 `decimals` 传给 formatNumberWithCommasFixed2 固定保留 2 位小数 */
function decimalsForNearZeroUsdValue(value, epsilon = 0.01) {
    const n = Number(value)
    if (!Number.isFinite(n)) return undefined
    if (n <= 0 || Math.abs(n) < epsilon) return 2
    return undefined
}
const getScaledSize = (size) => proportStyles.w1.width * size
const getScaledFontSize = (size) => (proportStyles.fs12.fontSize / 12) * size

function getContractQuantityDisplayValue(item, quantityDisplayMode) {
    if (quantityDisplayMode === CONTRACT_QUANTITY_DISPLAY_MODES.USDT) {
        return formatNumberWithCommasFixed2(item?.nowAmtTotal, '0.00')
    }

    if (item?.nowVolTotal == null || item?.nowVolTotal === '') {
        return '--'
    }

    // 和交易页保持一致：非 USDT 模式直接展示原始持仓数量
    return item.nowVolTotal
}

function ExplainableFieldLabel({ labelKey, onPress, theme, t }) {
    const label = (
        <AppText
            fontFamily="medium"
            style={proportStyles.fontSize13}
            className="font-[400] text-[--color-text-subtle]"
        >
            {t(labelKey)}
        </AppText>
    )
    if (!onPress) {
        return label
    }
    return (
        <Pressable
            onPress={onPress}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t(labelKey)}
        >
            <DashedUnderlineText
                dashColor={jsTheme[theme].colorTextSubtle}
                style={{
                    color: jsTheme[theme].colorTextSubtle,
                    paddingBottom: Platform.OS === 'ios' ? 2 : 3,
                }}
            >
                {t(labelKey)}
            </DashedUnderlineText>
        </Pressable>
    )
}
const styles = StyleSheet.create({
    animatedPriceText: {
        padding: 0,
        fontSize: Math.max(12, getScaledFontSize(14)),
        fontWeight: '500',
    },
    animatedPnlText: {
        padding: 0,
        fontSize: Math.max(12, getScaledFontSize(14)),
        fontWeight: '500',
        textAlign: 'right',
    },
    animatedRateText: {
        padding: 0,
        fontSize: Math.max(11, getScaledFontSize(12)),
        fontWeight: '500',
        textAlign: 'right',
    },
    iconWrapper: {
        width: getScaledSize(28),
        height: getScaledSize(28),
        marginRight: getScaledSize(8),
        borderRadius: getScaledSize(50),
        overflow: 'visible',
    },
})

/**
 * RWAStock 持仓项组件
 *
 * @param {object}   props
 * @param {object}   props.item                       持仓数据
 * @param {boolean}  [props.isLast=false]             是否为列表最后一项
 * @param {Function} [props.onSharePress]             点击分享回调
 * @param {Function} [props.onUnrealizedPnlLabelPress] 点击未实现盈亏标签回调
 * @param {Function} [props.onCostPriceLabelPress]    点击成本价标签回调
 * @param {'all'|'spot'|'crypto'} [props.source='all'] 组件使用来源，用于区分调用方：
 *   - 'all'    全部（默认）
 *   - 'spot'   现货
 *   - 'crypto' 加密货币
 */
export const RWAStock = React.memo(function RWAStock({
    item,
    isLast = false,
    onSharePress,
    onUnrealizedPnlLabelPress,
    onCostPriceLabelPress,
    source = 'all', // 来源：all-全部（默认） / spot-现货 / crypto-加密货币
}) {
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const showBalance = useSelector((state) => state.user.showBalance)

    // 根据来源过滤：spot 现货过滤掉 MSX；crypto 加密货币只保留 USDT 和 MSX；all 全部不过滤
    const symbol = item?.symbol
    if (source === 'spot' && symbol === 'MSX') {
        return null
    }
    if (source === 'crypto' && symbol !== 'USDT' && symbol !== 'MSX') {
        return null
    }

    const formatStableUnavailable = (item) => {
        try {
            const total = new BigNumber(
                String(item?.balance ?? 0)
                    .replace(/,/g, '')
                    .trim() || '0',
            )
            const avail = new BigNumber(
                String(item?.useBalance ?? 0)
                    .replace(/,/g, '')
                    .trim() || '0',
            )
            const v = BigNumber.max(total.minus(avail), 0)
            return formatNumberWithCommasFixed2(v, '0.00', true)
        } catch {
            return '0.00'
        }
    }
    const handleClickSymbol = (symbol, type) => {
        // MSX 走数字货币现货 K 线页，其它走 RWA 现货 K 线页（由 navigateToStonks100Chart 内部分流）
        navigateToStonks100Chart(navigation, { symbol }, { mode: 'navigate' })
    }

    if (item.symbol === 'USDT') {
        console.log(item)
        return (
            <View className="flex-col">
                <View className="flex-row" style={proportStyles.pb12}>
                    <View className="flex-row items-center flex-1" style={proportStyles.gap8}>
                        <View className="items-center justify-center" style={styles.iconWrapper}>
                            <Image
                                source={USDTICON}
                                style={{
                                    width: getScaledSize(28),
                                    height: getScaledSize(28),
                                }}
                                className="rounded-full"
                            />
                        </View>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className="font-[600] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {item.symbol}
                        </AppText>
                    </View>
                    <Pressable className="flex self-center mt-1" hitSlop={8} onPress={onSharePress}>
                        <ShareIcon size={scaleUp(16)} />
                    </Pressable>
                </View>
                <View className="flex-row justify-between" style={proportStyles.mt8}>
                    <View className="flex-col items-start" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('commonall_enterfield_title_balance')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className="font-[500] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : (
                                formatNumberWithCommasFixed2(item.balance, '0.00')
                            )}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className="font-[500] text-[--color-text-subtle]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text-subtle]">
                                    ***
                                </AppText>
                            ) : (
                                `$${formatNumberWithCommasFixed2(item.balance, '0.00')}`
                            )}
                        </AppText>
                    </View>
                    <View className="flex-col items-start" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_unavailable_label')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className="font-[500] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : (
                                formatStableUnavailable(item)
                            )}
                        </AppText>
                    </View>
                    <View className="flex-col items-end" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('account_asset_available')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className="font-[500] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : (
                                formatNumberWithCommasFixed2(item.useBalance, '0.00')
                            )}
                        </AppText>
                    </View>
                </View>
                {!isLast && (
                    <View
                        className="bg-[--color-border-line]"
                        style={[proportStyles.h1, proportStyles.mv20]}
                    />
                )}
            </View>
        )
    }

    return (
        <View
            className={`flex-col`}
            // style={[{ backgroundColor: 'red' }]}
        >
            {/* 头部 */}
            <Pressable
                onPress={() => handleClickSymbol(item.symbol, item.type)}
                className="flex-row"
                style={proportStyles.pb12}
            >
                {/* left */}
                <View className="flex-row items-center flex-1" style={proportStyles.gap8}>
                    {/* <View
                        className="bg-[--color-text]"
                        style={{
                            width: 30,
                            height: 30,
                            borderRadius: '50%',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <AppText fontFamily="medium" className="text-[14px] font-[500] text-[--bg-color] text-center" useFontForAllLanguages>
                            {String(item.symbol).slice(0, 1)}
                        </AppText>                 
                    </View> */}
                    <View className="items-center justify-center" style={styles.iconWrapper}>
                        <Blurred3DBadge
                            src={item.icons}
                            symbol={item.symbol}
                            product={item.product}
                            containerSize={getScaledSize(28)}
                            size={getScaledSize(28)}
                            circular
                        />
                    </View>

                    <View className="flex-col" style={proportStyles.gap4}>
                        <View className="flex flex-row items-center">
                            <AppText
                                fontFamily="medium"
                                style={proportStyles.fontSize15}
                                className="font-[600] text-[--color-text]"
                                useFontForAllLanguages
                            >
                                {String(item.symbol).toUpperCase() == 'MSX'
                                    ? item.symbol
                                    : item.symbol + '.M'}
                            </AppText>
                            <AppText
                                fontFamily="medium"
                                style={proportStyles.fontSize12}
                                className="font-[500] text-[--color-text-subtle]"
                                useFontForAllLanguages
                            >
                                {' / USDT'}
                            </AppText>
                        </View>
                        {/* <View className="flex-row gap-1">
                            <AppText
                                fontFamily="medium"
                                className="text-[12px] font-[500] text-[--color-text-subtle]"
                            >
                                买入/做多{' '}
                            </AppText>
                            <AppText
                                fontFamily="medium"
                                className="text-[12px] font-[500] text-[--color-text]"
                                useFontForAllLanguages
                            >
                                10X
                            </AppText>
                        </View> */}
                    </View>
                </View>
                {/* right */}
                <Pressable className="flex self-center mt-1" hitSlop={8} onPress={onSharePress}>
                    <ShareIcon size={scaleUp(16)} />
                </Pressable>
            </Pressable>
            <View className="flex-col" style={[proportStyles.gap12, proportStyles.mt8]}>
                <View className="flex-row justify-between">
                    <View className="flex-col" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className=" font-[400] text-[--color-text-subtle]"
                        >
                            {t('investment_balance')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className=" font-[500] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : (
                                formatNumberWithCommasFixed2(item.balance, '0.00')
                            )}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className=" font-[500] text-[--color-text-subtle]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text-subtle]">
                                    ***
                                </AppText>
                            ) : (
                                '$' + formatNumberWithCommasFixed2(item.amtTotal, '0.00')
                            )}
                        </AppText>
                    </View>
                    <View className="flex-col items-end" style={proportStyles.gap4}>
                        <ExplainableFieldLabel
                            labelKey="stonks_unrealized_profit_loss"
                            onPress={onUnrealizedPnlLabelPress}
                            theme={theme}
                            t={t}
                        />
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className={`text-[14px] font-[500] ${item?.pnlRatio > 0 ? 'text-[--color-text-up]' : item?.pnlRatio < 0 ? 'text-[--color-text-down]' : 'text-[--color-text-subtle]'}`}
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : parseFloat(item?.pnlAmt || 0) >= 0 ? (
                                `$${formatNumberWithCommasFixed2(item?.pnlAmt, '0.00')}`
                            ) : (
                                `-$${formatNumberWithCommasFixed2(Math.abs(Number(item?.pnlAmt)), '0.00')}`
                            )}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            useFontForAllLanguages
                            className={` font-[500] ${item?.pnlRatio > 0 ? 'text-[--color-text-up]' : item?.pnlRatio < 0 ? 'text-[--color-text-down]' : 'text-[--color-text-subtle]'}`}
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text-subtle]">
                                    ***
                                </AppText>
                            ) : item?.pnlRatio > 0 ? (
                                `+${formatNumberWithCommasFixed2(item?.pnlRatio, '0.00')}%`
                            ) : item?.pnlRatio < 0 ? (
                                `${formatNumberWithCommasFixed2(item?.pnlRatio, '0.00')}%`
                            ) : (
                                '0.00%'
                            )}
                        </AppText>
                    </View>
                </View>
                <View className="flex-row justify-between">
                    <View className="flex-col" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className=" font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_latest_price')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className="text-[14px] font-[500] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : (
                                '$' + formatNumberWithCommasFixed2(item.price, '0.00')
                            )}
                            {/* <AppText fontFamily="medium"
                                className={`${item?.pnlRatio > 0 ? 'text-[--color-text-up]' : item?.pnlRatio < 0 ? 'text-[--color-text-down]' : 'text-[--color-text-subtle]'}`}
                            >
                                {showBalance ? (
                                    <AppText fontFamily="medium" className="text-[--color-text]">***</AppText>
                                ) : (
                                    `(${
                                        item?.pnlRatio > 0
                                            ? `+${item?.pnlRatio}%`
                                            : item?.pnlRatio < 0
                                              ? `${item?.pnlRatio}%`
                                              : '0%'
                                    })`
                                )}
                            </AppText> */}
                        </AppText>
                    </View>
                    <View className="flex-col items-end" style={proportStyles.gap4}>
                        <ExplainableFieldLabel
                            labelKey="stonks_cost_price"
                            onPress={onCostPriceLabelPress}
                            theme={theme}
                            t={t}
                        />
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className="font-[500] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : item?.costPrice == 0 || item?.costPrice ? (
                                `$${formatNumberWithCommasFixed2(item?.costPrice, '0.00')}`
                            ) : (
                                '0.00'
                            )}
                        </AppText>
                    </View>
                </View>
            </View>
            {!isLast && (
                <View
                    className="bg-[--color-border-line]"
                    style={[proportStyles.h1, proportStyles.mv20]}
                />
            )}
        </View>
    )
})

export const RWAContract = React.memo(function RWAContract({ item, onSharePress, isLast = false }) {
    const { t } = useTranslation()
    const { theme, priceColorConfig } = useSelector((state) => state.user)
    const showBalance = useSelector((state) => state.user.showBalance)
    const {
        contractOrderQuantityMode = CONTRACT_QUANTITY_DISPLAY_MODES.USDT,
        setContractOrderQuantityMode,
    } = useTradeContractQuantityUnit() || {}

    const formatPrice = (value) => {
        return value.toFixed(item?.pricePrecision)
    }

    const upColor = priceColorConfig?.upColor || jsTheme[theme].colorTextUp
    const downColor = priceColorConfig?.downColor || jsTheme[theme].colorTextDown
    const neutralColor = jsTheme[theme].colorText
    const quantityDisplayUnit = getContractOrderRowQuantityUnit(contractOrderQuantityMode, item)
    const quantityDisplayValue = getContractQuantityDisplayValue(item, contractOrderQuantityMode)

    const handleClickSymbol = (symbol, coType) => {
        const filterSymbol = coType === 1 ? String(symbol).replace('USDT', '') : symbol
        navigation.navigate(
            'ContractDetails',
            buildContractDetailsRouteParams({ symbol: filterSymbol, coType }),
        )
    }
    const handleToggleQuantityMode = () => {
        /* 账户页与交易页共用一份数量显示模式，保证任一入口切换后都同步生效。 */
        setContractOrderQuantityMode?.(
            contractOrderQuantityMode === CONTRACT_QUANTITY_DISPLAY_MODES.USDT
                ? CONTRACT_QUANTITY_DISPLAY_MODES.NATIVE
                : CONTRACT_QUANTITY_DISPLAY_MODES.USDT,
        )
    }

    return (
        <View
            className="flex-col "
            // style={styles.cardBox}
        >
            {/* 头部 */}
            <View className="flex-row items-center justify-between">
                <Pressable
                    onPress={() => handleClickSymbol(item.symbol, item.coType)}
                    className="flex-row items-center flex-1"
                    style={[proportStyles.gap8, proportStyles.mb10]}
                >
                    <View
                        className={`bg-[${item.longFlag === 1 ? '--color-text-up' : '--color-text-down'}]`}
                        style={[
                            proportStyles.pb2,
                            // proportStyles.pt0,
                            proportStyles.ph4,
                            proportStyles.br4,
                        ]}
                    >
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize12}
                            className="text-[#fff] text-center font-[600] leading-normal"
                            useFontForAllLanguages
                        >
                            {item.longFlag == 1 ? t('stonks_open_long') : t('stonks_open_short')}
                        </AppText>
                    </View>
                    <AppText
                        fontFamily="medium"
                        style={proportStyles.fontSize14}
                        className="text-[--color-text] font-[500] leading-normal"
                        useFontForAllLanguages
                    >
                        {item.coType === 1 ? item.symbol + 'USDT' : item.symbol}
                    </AppText>
                    <View
                        style={[proportStyles.ph6, proportStyles.pv2, proportStyles.br4]}
                        className={`${item.longFlag === 1 ? 'bg-[--color-bg-green-t12]' : 'bg-[--color-bg-orange-t12]'}`}
                    >
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize12}
                            className={`text-[${item.longFlag === 1 ? '--color-text-up' : '--color-text-down'}] font-[500]`}
                            useFontForAllLanguages
                        >
                            {item.marginMode === 1
                                ? t('trade_charts_subtitle_riskreward_crossposition')
                                : t('trade_charts_subtitle_riskreward_isoposition')}
                            {item.leverage + 'X'}
                        </AppText>
                    </View>
                </Pressable>
                <Pressable hitSlop={8} style={proportStyles.mb10} onPress={onSharePress}>
                    <ShareIcon size={scaleUp(16)} />
                </Pressable>
            </View>
            <View className="flex-col" style={[proportStyles.gap12, proportStyles.mt8]}>
                <View className="flex-row justify-between">
                    <View className="flex-col" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_unrealized_pnl')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            useFontForAllLanguages
                            style={{
                                padding: 0,
                                width: getScaledSize(120),
                                fontWeight: '600',
                                ...proportStyles.fontSize16,
                                color:
                                    parseFloat(item.pnl || 0) > 0
                                        ? upColor
                                        : parseFloat(item.pnl || 0) < 0
                                          ? downColor
                                          : neutralColor,
                            }}
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : parseFloat(item.pnl || 0) >= 0 ? (
                                `+$${formatNumberWithCommasFixed2(item.pnl, '0.00')}`
                            ) : (
                                `-$${formatNumberWithCommasFixed2(Math.abs(item.pnl), '0.00')}`
                            )}
                        </AppText>
                    </View>
                    <View className="flex-col items-end" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className=" font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_share_modal_rate')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            useFontForAllLanguages
                            style={{
                                padding: 0,
                                width: getScaledSize(120),
                                textAlign: 'right',
                                ...proportStyles.fontSize16,
                                fontWeight: '600',
                                color:
                                    parseFloat(item.rateReturn || 0) > 0
                                        ? upColor
                                        : parseFloat(item.rateReturn || 0) < 0
                                          ? downColor
                                          : neutralColor,
                            }}
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : (
                                `${item.rateReturn}%`
                            )}
                        </AppText>
                    </View>
                </View>
                <View className="flex-row justify-between">
                    <View className="flex-col" style={proportStyles.gap4}>
                        <View className="flex-row items-center" style={proportStyles.gap4}>
                            <AppText
                                fontFamily="medium"
                                style={proportStyles.fontSize13}
                                className="font-[400] text-[--color-text-subtle]"
                            >
                                {`${t('trade_contract_position_quantity')}(${quantityDisplayUnit})`}
                            </AppText>
                            <Pressable hitSlop={6} onPress={handleToggleQuantityMode}>
                                <SwapIcon size={scaleUp(16)} />
                            </Pressable>
                        </View>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className="font-[600] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : (
                                quantityDisplayValue
                            )}
                        </AppText>
                    </View>
                    <View className="flex-col items-end" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_margin')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className="font-[600] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : (
                                formatNumberWithCommasFixed2(item.posMargin, '--')
                            )}
                        </AppText>
                    </View>
                </View>

                <View className="flex-row justify-between">
                    <View className="flex-col" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_opening_prices')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className="font-[600] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : (
                                formatNumberWithCommasFixed2(item.avgPrice, '--')
                            )}
                        </AppText>
                    </View>
                    <View className="flex-col items-end" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_mark_price')}
                        </AppText>
                        {showBalance ? (
                            <AppText
                                fontFamily="medium"
                                style={proportStyles.fontSize15}
                                className="font-[600] text-[--color-text] text-right"
                            >
                                ***
                            </AppText>
                        ) : (
                            <AppText
                                fontFamily="medium"
                                useFontForAllLanguages
                                style={proportStyles.fontSize15}
                                className="text-[--color-text] font-[600] text-right"
                            >
                                {formatNumberWithCommasFixed2(item.markPrice, '--')}
                            </AppText>
                        )}
                    </View>
                </View>
                <View className="flex-row justify-between">
                    <View className="flex-col" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('stonks_liquidation_price')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className="font-[600] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : (
                                formatNumberWithCommasFixed2(item.liqPrice, '--')
                            )}
                        </AppText>
                    </View>
                    <View className="flex-col items-end" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('trade_stop_order_chart_tp_sl_quick_add_tp')}/
                            {t('trade_stop_order_chart_tp_sl_quick_add_sl')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className="font-[600] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : (
                                `${formatNumberWithCommasFixed2(item.profitPrice, '--')} / ${formatNumberWithCommasFixed2(item.lossPrice, '--')}`
                            )}
                        </AppText>
                    </View>
                </View>
                <View className="flex-row justify-between">
                    <View className="flex-col" style={proportStyles.gap4}>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize13}
                            className="font-[400] text-[--color-text-subtle]"
                        >
                            {t('trade_contract_margin_ratio')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize15}
                            className="font-[600] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {showBalance ? (
                                <AppText fontFamily="medium" className="text-[--color-text]">
                                    ***
                                </AppText>
                            ) : item.marginRate != null && item.marginRate !== '' ? (
                                `${item.marginRate}%`
                            ) : (
                                '--'
                            )}
                        </AppText>
                    </View>
                </View>
            </View>
            {/* 分隔线 */}
            {!isLast && (
                <View
                    className="bg-[--color-border-line]"
                    style={[proportStyles.h1, proportStyles.mv20]}
                />
            )}
        </View>
    )
})

// export default function PortfolioScreen({ handleShare = () => {} }) {
//     const { t } = useTranslation()
//     const isFocused = useIsFocused()

//     // 现货持仓列表：仅在本组件内维护与轮询，避免抬高账户页（index）状态导致无关区域重渲染
//     const [currentMystockPosition, setCurrentMystockPosition] = useState([])
//     // 合约持仓：与原先 index 一致，接口返回对象（含 posList / AcctBalance 等）
//     const [currentMyPosition, setCurrentMyPosition] = useState([])
//     // 0 = 现货列表 / 1 = 合约列表；决定展示哪一段列表以及轮询哪一个接口
//     const [changeListState, setChangeListState] = useState(0)

//     /** 拉取现货持仓（过滤 USDT），写入本地 state */
//     const fetchSpotPositions = useCallback(() => {
//         return stockMySpotPos({ page: 1, pageSize: 100 }).then((res) => {
//             const filtered = (Array.isArray(res?.data?.items) ? res.data.items : []).filter(
//                 (item) => item?.symbol?.toUpperCase() !== 'USDT',
//             )
//             setCurrentMystockPosition(filtered)
//             return res
//         })
//     }, [])

//     /** 拉取合约持仓汇总，写入本地 state */
//     const fetchContractPositions = useCallback(() => {
//         return getStockContractPositions({ page: 1, pageSize: 100 }).then((res) => {
//             const positionData = {
//                 AcctBalance: res?.data.AcctBalance,
//                 balance: res?.data.balance,
//                 pnlTotal: res?.data.pnlTotal,
//                 posList: res?.data.posList || [],
//             }
//             setCurrentMyPosition(positionData)
//             return res
//         })
//     }, [])

//     // 与原先 index 一致：页面聚焦时按当前 tab 轮询（现货 8s / 合约 4s），切换 tab 时切换轮询目标
//     useEffect(() => {
//         if (!isFocused) return

//         let pollFunction
//         let time

//         if (changeListState == 0) {
//             pollFunction = fetchSpotPositions
//             time = 8000
//         } else if (changeListState == 1) {
//             pollFunction = fetchContractPositions
//             time = 4000
//         } else {
//             return
//         }

//         pollFunction()
//         const interval = setInterval(pollFunction, time)
//         return () => clearInterval(interval)
//     }, [changeListState, isFocused])

//     // 与原先 Account 页一致：根据当前合约持仓的 symbol 列表订阅行情（供列表内 pubSub 等使用）
//     useTradingData(currentMyPosition?.posList)

//     const headersTitle = [t('dela_spot'), t('tab_bar_text_contract')]

//     // 安全处理
//     const positionList = Array.isArray(currentMyPosition)
//         ? currentMyPosition
//         : currentMyPosition?.posList || []
//     const myStockList = Array.isArray(currentMystockPosition)
//         ? currentMystockPosition
//         : currentMystockPosition || []

//     return (
//         <View className="flex-1 gap-[20px]">
//             <View className="flex-row gap-[10px]">
//                 {headersTitle.map((item, index) => (
//                     <Pressable
//                         key={`header-${index}`}
//                         onPress={() => setChangeListState(index)}
//                         style={[styles.tabChip]}
//                         className={`${changeListState === index ? 'bg-[--color-background-primary100]' : ''} px-[12px] h-[30px]  items-center justify-center`}
//                     >
//                         <AppText fontFamily="medium"
//                             style={proportStyles.fontSize13}
//                             className="font-[500] text-[--color-text] text-center"
//                         >
//                             {item}
//                         </AppText>
//                     </Pressable>
//                 ))}
//             </View>
//             {changeListState === 0 ? (
//                 myStockList && myStockList.length > 0 ? (
//                     myStockList.map((item, index) => (
//                         <RWAStock key={`RWAStock-${index}`} item={item} handleShare={handleShare} />
//                     ))
//                 ) : (
//                     <View
//                         className="items-center justify-center"
//                         // style={{ height: '30%' }}
//                     >
//                         <EmptyDataComponent
//                             showEmpty={true}
//                             customText={t('common_no_related_data')}
//                         />
//                     </View>
//                 )
//             ) : null}

//             {changeListState === 1 ? (
//                 positionList && positionList.length > 0 ? (
//                     positionList.map((item, index) => (
//                         <RWAContract
//                             key={`RWAContract-${index}`}
//                             item={item}
//                             handleShare={handleShare}
//                             t={t}
//                         />
//                     ))
//                 ) : (
//                     <View
//                         className="items-center justify-center"
//                         // style={{ height: '30%' }}
//                     >
//                         <EmptyDataComponent
//                             showEmpty={true}
//                             t={t}
//                             customText={t('common_no_related_data')}
//                         />
//                     </View>
//                 )
//             ) : null}
//         </View>
//     )
// }
