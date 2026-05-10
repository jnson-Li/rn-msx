import React from 'react'
import { View, FlatList, RefreshControl, StyleSheet, Pressable, Image } from 'react-native'
import { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigation } from '@react-navigation/native'
import { HStack, VStack } from '@/components/ui'
import { useTranslation } from 'react-i18next'
import { useSelector, useDispatch } from 'react-redux'
import { setMyAcctPosList } from '@/store/slices/dealslices'
import { stockMySpotPos } from '@/api/us-trade'
import { emitter } from '@/utils/bus.js'
import Blurred3DBadge from '@/components/Blurred3DImage'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import ShareIcon from '@/assets/icon/trade/ShareIcon'
import AppText from '@/components/AppText'
import BigNumber from 'bignumber.js'
import { canNavigateRwaSpotChart, navigateToStonks100Chart } from '@/utils/rwaSpotChartNav.js'
import USDTICON from '@/assets/images/chain-logo/USDT.png'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

const formatDisplaySymbol = (symbol) => {
    const raw = String(symbol || '').trim()
    if (!raw) return '--'
    if (raw === 'USDT' || raw === 'USD') return raw
    if (raw.endsWith('.M')) return raw
    // 数字货币交易对（如 BTCUSDT/ETHUSDT）不追加 .M，RWA 标的追加 .M
    if (/USDT$/i.test(raw) || /USD$/i.test(raw) || raw.includes('/')) return raw
    return `${raw}.M`
}

/** USDT/USD：不可用 = 总余额 − 可用 */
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
        return v.decimalPlaces(2, BigNumber.ROUND_DOWN).toFixed(2)
    } catch {
        return '0.00'
    }
}

const CurrentHoldings = ({ shareDialogRef }) => {
    const { t } = useTranslation()
    const navigation = useNavigation()
    const [loading, setLoading] = useState(false)
    const dispatch = useDispatch()
    const { myAcctPosList } = useSelector((state) => state.deal)
    const [dataList, setDataList] = useState(myAcctPosList)

    /** USDT / USD 稳定币资产置顶 */
    const sortedDataList = useMemo(() => {
        const list = dataList || []
        const usdt = []
        const usd = []
        const rest = []
        for (const item of list) {
            if (item?.symbol === 'USDT') usdt.push(item)
            else if (item?.symbol === 'USD') usd.push(item)
            else rest.push(item)
        }
        return [...usdt, ...usd, ...rest]
    }, [dataList])

    const openShareModal = useCallback(
        (item) => {
            const isUsd = item?.symbol === 'USDT' || item?.symbol === 'USD'
            const tokenKey = isUsd
                ? String(item?.symbol || 'USDT')
                : formatDisplaySymbol(item?.symbol)
            const sharePayload = {
                tokenKey,
                pnlRatio: isUsd ? '0' : String(item?.pnlRatio ?? '0'),
                pnlAmt: isUsd ? '0' : String(item?.pnlAmt ?? '0'),
                balance: String(item?.balance ?? '0'),
                price: isUsd ? '1.00' : String(item?.price ?? '0'),
                costPrice: isUsd ? '1.00' : String(item?.costPrice ?? '0'),
                pricePrecision: item?.pricePrecision || 2,
                amtTotal: String(item?.amtTotal ?? item?.balance ?? '0'),
            }

            shareDialogRef?.current?.open?.(sharePayload)
        },
        [shareDialogRef],
    )

    const getStockMyAcctPos = async () => {
        setLoading(true)
        try {
            const res = await stockMySpotPos({
                symbol: '',
                userId: 1,
            })

            if (res.extra.code == 0) {
                if (res.data.items == null) {
                    dispatch(setMyAcctPosList([]))
                } else {
                    dispatch(setMyAcctPosList(res.data.items))
                }
            }
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        setDataList(myAcctPosList || [])
    }, [myAcctPosList])

    useEffect(() => {
        if (myAcctPosList.length == 0) {
            getStockMyAcctPos()
        }
        emitter.on('DEALS_DONE', getStockMyAcctPos)
        return () => emitter.off('DEALS_DONE', getStockMyAcctPos)
    }, [])

    return (
        <View style={styles.root}>
            <FlatList
                data={sortedDataList}
                scrollEnabled={false}
                contentContainerStyle={
                    !loading && sortedDataList.length === 0 ? styles.emptyListContent : undefined
                }
                renderItem={({ item, index }) => (
                    <View key={index} style={styles.assetCard}>
                        <HStack
                            className="items-center justify-between"
                            style={styles.assetHeaderRow}
                        >
                            <HStack className="items-center" style={styles.assetHeaderLeft}>
                                <View
                                    style={styles.iconWrapper}
                                    className="items-center justify-center "
                                >
                                    {item?.symbol === 'USDT' || item?.symbol === 'USD' ? (
                                        <Image
                                            source={USDTICON}
                                            style={{ width: '100%', height: '100%' }}
                                            className="rounded-full"
                                        />
                                    ) : (
                                        <Blurred3DBadge
                                            src={item?.icon}
                                            symbol={item?.symbol}
                                            product={item?.product ?? item?.type}
                                            containerSize={scaleUp(30)}
                                            size={scaleUp(22)}
                                        />
                                    )}
                                </View>
                                {canNavigateRwaSpotChart(item?.symbol) ? (
                                    <Pressable
                                        onPress={() => navigateToStonks100Chart(navigation, item)}
                                        hitSlop={6}
                                    >
                                        <AppText
                                            className="text-[--color-text] font-[500]"
                                            style={styles.assetSymbol}
                                            fontFamily="medium"
                                            useFontForAllLanguages
                                        >
                                            {formatDisplaySymbol(item?.symbol)}
                                            {item?.symbol === 'USDT' || item?.symbol === 'USD'
                                                ? ''
                                                : '/USDT'}
                                        </AppText>
                                    </Pressable>
                                ) : (
                                    <AppText
                                        className="text-[--color-text] font-[500]"
                                        style={styles.assetSymbol}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {formatDisplaySymbol(item?.symbol)}
                                        {item?.symbol === 'USDT' || item?.symbol === 'USD'
                                            ? ''
                                            : '/USDT'}
                                    </AppText>
                                )}
                            </HStack>
                            <Pressable onPress={() => openShareModal(item)}>
                                <ShareIcon size={scaleUp(17)} />
                            </Pressable>
                        </HStack>

                        {item?.symbol === 'USDT' || item?.symbol === 'USD' ? (
                            <HStack className="justify-between" style={styles.assetUsdtRow}>
                                <VStack style={styles.assetUsdtCol}>
                                    <AppText
                                        className="text-[--color-text-subtle]"
                                        style={styles.assetLabel}
                                        fontFamily="regular"
                                    >
                                        {t('commonall_enterfield_title_balance')}
                                    </AppText>
                                    <AppText
                                        className="text-[--color-text] font-[500]"
                                        style={styles.assetMainValue}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {formatNumberWithCommasFixed2(item?.balance, '0.00')}
                                    </AppText>
                                    <AppText
                                        className="text-[--color-text-subtle]"
                                        style={styles.assetSubValue}
                                        fontFamily="regular"
                                        useFontForAllLanguages
                                    >
                                        ${formatNumberWithCommasFixed2(item?.balance, '0.00')}
                                    </AppText>
                                </VStack>
                                <VStack style={styles.assetUsdtColMiddle}>
                                    <AppText
                                        className="text-[--color-text-subtle]"
                                        style={styles.assetLabel}
                                        fontFamily="regular"
                                    >
                                        {t('stonks_unavailable_label')}
                                    </AppText>
                                    <AppText
                                        className="text-[--color-text] font-[500]"
                                        style={styles.assetMainValue}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {formatStableUnavailable(item)}
                                    </AppText>
                                </VStack>
                                <VStack style={styles.assetUsdtColRight}>
                                    <AppText
                                        className="text-[--color-text-subtle]"
                                        style={styles.assetLabel}
                                        fontFamily="regular"
                                    >
                                        {t('account_asset_available')}
                                    </AppText>
                                    <AppText
                                        className="text-[--color-text] font-[500]"
                                        style={styles.assetMainValue}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                    >
                                        {formatNumberWithCommasFixed2(item?.useBalance, '0.00')}
                                    </AppText>
                                </VStack>
                            </HStack>
                        ) : (
                            <View>
                                <HStack className="justify-between" style={styles.assetInfoRow}>
                                    <VStack style={styles.assetInfoCol}>
                                        <AppText
                                            className="text-[--color-text-subtle]"
                                            style={styles.assetLabel}
                                            fontFamily="regular"
                                        >
                                            {t('commonall_enterfield_title_balance')}
                                        </AppText>
                                        <AppText
                                            className="text-[--color-text] font-[500]"
                                            style={styles.assetMainValue}
                                            fontFamily="medium"
                                            useFontForAllLanguages
                                        >
                                            {formatNumberWithCommasFixed2(item?.balance, '0.00')}
                                        </AppText>
                                        <AppText
                                            className="text-[--color-text-subtle]"
                                            style={styles.assetSubValue}
                                            fontFamily="regular"
                                            useFontForAllLanguages
                                        >
                                            ${formatNumberWithCommasFixed2(item?.amtTotal, '0.00')}
                                        </AppText>
                                    </VStack>
                                    <VStack style={styles.assetInfoColRight}>
                                        <AppText
                                            className="text-[--color-text-subtle]"
                                            style={styles.assetLabel}
                                            fontFamily="regular"
                                        >
                                            {t('stonks_unrealized_profit_loss')}
                                        </AppText>
                                        <AppText
                                            className={`font-[500] text-[--color-text]`}
                                            style={styles.assetMainValue}
                                            fontFamily="medium"
                                            useFontForAllLanguages
                                        >
                                            {Number(item?.pnlRatio) > 0
                                                ? `+${Number(item?.pnlRatio).toFixed(2)}%`
                                                : `${Number(item?.pnlRatio || 0).toFixed(2)}%`}
                                        </AppText>
                                        <AppText
                                            className={`font-[500] ${
                                                Number(item?.pnlAmt) > 0
                                                    ? 'text-[#00C805]'
                                                    : Number(item?.pnlAmt) < 0
                                                      ? 'text-[#FF5000]'
                                                      : 'text-[--color-text]'
                                            }`}
                                            style={styles.assetSubValueStrong}
                                            fontFamily="medium"
                                            useFontForAllLanguages
                                        >
                                            {Number(item?.pnlAmt) > 0
                                                ? `+$${Number(item?.pnlAmt).toFixed(2)}`
                                                : Number(item?.pnlAmt) < 0
                                                  ? `-$${Math.abs(Number(item?.pnlAmt)).toFixed(2)}`
                                                  : `$${Number(item?.pnlAmt || 0).toFixed(2)}`}
                                        </AppText>
                                    </VStack>
                                </HStack>
                                <HStack
                                    className="justify-between"
                                    style={styles.assetInfoRowBottom}
                                >
                                    <VStack style={styles.assetInfoCol}>
                                        <AppText
                                            className="text-[--color-text-subtle]"
                                            style={styles.assetLabel}
                                            fontFamily="regular"
                                        >
                                            {t('stonks_latest_price')}
                                        </AppText>
                                        <AppText
                                            className="text-[--color-text] font-[500]"
                                            style={styles.assetMainValue}
                                            fontFamily="medium"
                                            useFontForAllLanguages
                                        >
                                            ${formatNumberWithCommasFixed2(item?.price, '0.00')}
                                        </AppText>
                                    </VStack>
                                    <VStack style={styles.assetInfoColRight}>
                                        <AppText
                                            className="text-[--color-text-subtle]"
                                            style={styles.assetLabel}
                                            fontFamily="regular"
                                        >
                                            {t('stonks_cost_price')}
                                        </AppText>
                                        <AppText
                                            className="text-[--color-text] font-[500]"
                                            style={styles.assetMainValue}
                                            fontFamily="medium"
                                            useFontForAllLanguages
                                        >
                                            ${formatNumberWithCommasFixed2(
                                                item?.costPrice,
                                                '0.00',
                                            )}
                                        </AppText>
                                    </VStack>
                                </HStack>
                            </View>
                        )}
                    </View>
                )}
                ListEmptyComponent={
                    <View
                        style={styles.emptyStateWrap}
                        className="flex-col items-center justify-center"
                    >
                        <NoDataIcon size={108} fill={''} />
                        <AppText
                            className="text-[12px] font-[400] text-center text-[--color-text] mt-[20px]"
                            style={styles.noDataText}
                            fontFamily="regular"
                        >
                            {t('stonks_no_assets')}
                        </AppText>
                    </View>
                }
                keyExtractor={(item, index) => index.toString()}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        tintColor="#d9d9d9"
                        refreshing={loading}
                        onRefresh={() => {
                            getStockMyAcctPos()
                        }}
                    />
                }
            />
        </View>
    )
}

const styles = StyleSheet.create({
    root: {
        paddingHorizontal: scaleUp(16),
        paddingBottom: scaleUpVertical(32),
    },
    assetCard: {
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.08)',
        paddingVertical: scaleUpVertical(14),
        backgroundColor: 'transparent',
    },
    assetHeaderRow: {
        marginBottom: scaleUpVertical(10),
    },
    assetHeaderLeft: {
        gap: scaleUp(10),
    },
    iconWrapper: {
        width: scaleUp(32),
        height: scaleUp(32),
        borderRadius: scaleUp(999),
        overflow: 'visible',
    },
    assetSymbol: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(24),
    },
    assetUsdtRow: {
        marginTop: scaleUpVertical(4),
    },
    assetUsdtCol: {
        flex: 1.2,
        alignItems: 'flex-start',
    },
    assetUsdtColMiddle: {
        flex: 1,
        alignItems: 'center',
    },
    assetUsdtColRight: {
        flex: 1,
        alignItems: 'flex-end',
    },
    assetInfoRow: {
        marginTop: scaleUpVertical(2),
    },
    assetInfoRowBottom: {
        marginTop: scaleUpVertical(10),
    },
    assetInfoCol: {
        flex: 1,
        alignItems: 'flex-start',
    },
    assetInfoColRight: {
        flex: 1,
        alignItems: 'flex-end',
    },
    assetLabel: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(18),
    },
    assetMainValue: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
    },
    assetSubValue: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
    },
    assetSubValueStrong: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
        marginTop: scaleUpVertical(2),
    },
    noDataText: {
        fontSize: scaleUpFont(13),
        lineHeight: scaleUpFont(19),
    },
    emptyStateWrap: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyListContent: {
        flexGrow: 1,
        justifyContent: 'center',
        minHeight: scaleUpVertical(260),
    },
})

export default CurrentHoldings
