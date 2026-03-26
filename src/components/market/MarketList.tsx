import React, { memo } from 'react'
import { FlatList, ListRenderItem, Pressable, StyleSheet, Text, View } from 'react-native'
import type { MarketRowItem, SortState } from '@/types/market'
import MarketSkeletonList from './MarketSkeletonList'
import { t } from 'i18next'
import { truncateDecimals2 } from '@/utils/utils'
import Blurred3DBadge from '../Blurred3DImage'
import navigation from '@/navigation/navigation'
import NetworkError from '@/assets/icon/NetworkError'
import { moderateScale, scale, verticalScale } from '@/utils/size-matters'

interface Props {
    scrollEnabled?: boolean
    items: MarketRowItem[]
    loading: boolean
    error: string | null
    hasRequested?: boolean
    limit?: number
    showHeader?: boolean
    sortState?: SortState
    onPressSortPrice?: () => void
    onPressSortChange?: () => void
    emptyText?: string
    contentContainerStyle?: object
    activeCategoryKey?: string
}

const styles = StyleSheet.create({
    sortArrowContainer: {
        marginLeft: scale(4),
    },
    sortArrowText: {
        fontSize: Math.max(10, moderateScale(10, 0.2)),
        lineHeight: Math.max(10, moderateScale(10, 0.15)),
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: verticalScale(50),
        paddingVertical: verticalScale(6),
    },
    iconWrapper: {
        width: scale(28),
        height: scale(28),
        marginRight: scale(12),
        borderRadius: scale(999),
    },
    symbolContainer: {
        flex: 1,
        paddingRight: scale(12),
    },
    symbolRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    symbolText: {
        fontSize: Math.max(14, moderateScale(14, 0.2)),
        lineHeight: Math.max(18, moderateScale(18, 0.15)),
    },
    contractTag: {
        marginLeft: scale(4),
        paddingHorizontal: scale(4),
        borderRadius: scale(4),
    },
    contractTagText: {
        fontSize: Math.max(12, moderateScale(12, 0.2)),
        lineHeight: Math.max(16, moderateScale(16, 0.15)),
    },
    priceText: {
        fontSize: Math.max(14, moderateScale(14, 0.2)),
        lineHeight: Math.max(18, moderateScale(18, 0.15)),
    },
    changeBadge: {
        minWidth: scale(72),
        marginLeft: scale(24),
        borderRadius: scale(4),
        paddingVertical: verticalScale(4),
    },
    changeText: {
        fontSize: Math.max(14, moderateScale(14, 0.2)),
        lineHeight: Math.max(18, moderateScale(18, 0.15)),
    },
    headerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: scale(4),
        marginBottom: verticalScale(8),
    },
    headerText: {
        fontSize: Math.max(12, moderateScale(12, 0.2)),
        lineHeight: Math.max(16, moderateScale(16, 0.15)),
    },
    headerName: {
        flex: 1,
    },
    headerPrice: {
        width: scale(96),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    headerChange: {
        width: scale(92),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    statusContainer: {
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        gap: verticalScale(8),
        paddingVertical: verticalScale(32),
    },
    errorTitle: {
        fontSize: Math.max(16, moderateScale(16, 0.2)),
        lineHeight: Math.max(22, moderateScale(22, 0.15)),
    },
    errorDesc: {
        fontSize: Math.max(12, moderateScale(12, 0.2)),
        lineHeight: Math.max(18, moderateScale(18, 0.15)),
    },
    emptyContainer: {
        paddingVertical: verticalScale(32),
    },
    emptyText: {
        fontSize: Math.max(14, moderateScale(14, 0.2)),
        lineHeight: Math.max(20, moderateScale(20, 0.15)),
    },
})

function SortArrow({ active, order }: { active: boolean; order: 'asc' | 'desc' | null }) {
    return (
        <View style={styles.sortArrowContainer}>
            <Text
                style={styles.sortArrowText}
                className={active && order === 'desc' ? 'text-white' : 'text-[#555]'}
            >
                ▲
            </Text>
            <Text
                style={styles.sortArrowText}
                className={active && order === 'asc' ? 'text-white' : 'text-[#555]'}
            >
                ▼
            </Text>
        </View>
    )
}

const MarketRow = memo(function MarketRow({
    item,
    activeCategoryKey,
}: {
    item: MarketRowItem
    activeCategoryKey?: string
}) {
    const price = Number(item.price ?? item.lastPrice ?? 0)
    const todaysChangePerc = Number(item.todaysChangePerc ?? item.changePct ?? 0)
    const isUp = todaysChangePerc > 0
    const isFlat = todaysChangePerc === 0
    const hideContractTag =
        activeCategoryKey === 'rwa_futures' || activeCategoryKey === 'crypto_futures'
    const displaySymbol =
        activeCategoryKey === 'crypto' ? item.symbol.replace(/USDT$/i, '') : item.symbol

    const badgeClass = isFlat ? 'bg-[#A3A3A3]' : isUp ? 'bg-[#00C805]' : 'bg-[#FF5000]'

    const priceText = `$${truncateDecimals2(price, 2)}`
    const changeText = `${todaysChangePerc > 0 ? '+' : ''}${truncateDecimals2(todaysChangePerc, 2)}%`

    return (
        <Pressable
            style={styles.row}
            onPress={() => {
                if (!hideContractTag) return
                navigation.navigate('BottomTabs', {
                    screen: 'ContractPage',
                    params: { symbol: item.symbol },
                })
            }}
        >
            <View className="items-center justify-center bg-[#1C1C1E]" style={styles.iconWrapper}>
                <Blurred3DBadge
                    src={item.icon}
                    symbol={item.symbol}
                    product={item.product}
                    containerSize={scale(28)}
                    size={scale(20)}
                />
            </View>

            <View style={styles.symbolContainer}>
                <View style={styles.symbolRow}>
                    <Text style={styles.symbolText} className="font-medium text-[--color-text]">
                        {displaySymbol}
                    </Text>
                    {activeCategoryKey === 'rwa' && (
                        <View className="flex flex-row items-center justify-center">
                            <Text
                                style={styles.symbolText}
                                className="font-medium text-[--color-text]"
                            >
                                .M
                            </Text>
                            <Text
                                style={styles.contractTagText}
                                className="text-center font-[500] ml-1 text-[--color-text-subtle]"
                            >
                                /USDT
                            </Text>
                        </View>
                    )}
                    {activeCategoryKey === 'crypto' && (
                        <Text
                            style={styles.contractTagText}
                            className="text-center font-[500] ml-1 text-[--color-text-subtle]"
                        >
                            /USDT
                        </Text>
                    )}
                    {activeCategoryKey === 'rwa_futures' && (
                        <View className="flex flex-row items-center justify-center">
                            <Text
                                style={styles.symbolText}
                                className="font-medium text-[--color-text]"
                            >
                                -USD
                            </Text>
                            <View
                                style={[
                                    styles.contractTag,
                                    { backgroundColor: 'rgba(254, 174, 43, 0.20)' },
                                ]}
                            >
                                <Text
                                    style={styles.contractTagText}
                                    className="text-center font-[400] text-[#FEAE2B]"
                                >
                                    {t('trade_pricelist_subtab_perpetual')}
                                </Text>
                            </View>
                        </View>
                    )}
                    {activeCategoryKey === 'crypto_futures' && (
                        <View
                            style={[
                                styles.contractTag,
                                { backgroundColor: 'rgba(254, 174, 43, 0.20)' },
                            ]}
                        >
                            <Text
                                style={styles.contractTagText}
                                className="text-center font-[400] text-[#FEAE2B]"
                            >
                                {t('trade_pricelist_subtab_perpetual')}
                            </Text>
                        </View>
                    )}
                </View>
            </View>

            <Text style={styles.priceText} className="text-right font-medium text-[--color-text]">
                {priceText}
            </Text>

            <View className={`items-center ${badgeClass}`} style={styles.changeBadge}>
                <Text style={styles.changeText} className="font-[500] text-[--bg-color]">
                    {changeText}
                </Text>
            </View>
        </Pressable>
    )
})

function MarketListHeader({
    showHeader,
    sortState,
    onPressSortPrice,
    onPressSortChange,
}: {
    showHeader: boolean
    sortState: SortState
    onPressSortPrice?: () => void
    onPressSortChange?: () => void
}) {
    if (!showHeader) return null

    return (
        <View style={styles.headerContainer}>
            <Text
                style={[styles.headerText, styles.headerName]}
                className="text-[--color-text-subtle]"
            >
                {t('swaptrade_market_item_name')}
            </Text>

            <Pressable
                // onPress={onPressSortPrice}
                style={styles.headerPrice}
            >
                <Text style={styles.headerText} className="text-[--color-text-subtle]">
                    {t('stonks_latest_price')}
                </Text>
                {/* <SortArrow
                    active={sortState.field === 'lastPrice'}
                    order={sortState.field === 'lastPrice' ? sortState.order : null}
                /> */}
            </Pressable>

            <Pressable
                // onPress={onPressSortChange}
                style={styles.headerChange}
            >
                <Text style={styles.headerText} className="text-[--color-text-subtle]">
                    {t('market_today_change')}
                </Text>
                {/* <SortArrow
                    active={sortState.field === 'changePct'}
                    order={sortState.field === 'changePct' ? sortState.order : null}
                /> */}
            </Pressable>
        </View>
    )
}

export default function MarketList({
    scrollEnabled = true,
    items,
    loading,
    error,
    hasRequested = true,
    limit,
    showHeader = true,
    sortState = { field: null, order: null },
    onPressSortPrice,
    onPressSortChange,
    emptyText = 'No data',
    contentContainerStyle,
    activeCategoryKey,
}: Props) {
    // const displayItems = useMemo(() => {
    //     if (typeof limit === 'number') return items.slice(0, limit)
    //     return items
    // }, [items, limit])

    const renderItem: ListRenderItem<MarketRowItem> = ({ item }) => {
        return <MarketRow item={item} activeCategoryKey={activeCategoryKey} />
    }

    const shouldShowInitialLoading = !hasRequested && !error && items.length === 0
    const header = (
        <MarketListHeader
            showHeader={showHeader}
            sortState={sortState}
            onPressSortPrice={onPressSortPrice}
            onPressSortChange={onPressSortChange}
        />
    )

    if ((loading && items.length === 0) || shouldShowInitialLoading) {
        return (
            <View className="flex-1">
                {header}
                <MarketSkeletonList rows={typeof limit === 'number' ? limit : 7} />
            </View>
        )
    }

    if (error && items.length === 0) {
        return (
            <View className="flex-1">
                {header}
                <View style={styles.statusContainer}>
                    <NetworkError size={scale(100)} />
                    <Text style={styles.errorTitle} className="text-center text-[--color-text]">
                        {t('market_list_error_title')}
                    </Text>
                    <Text
                        style={styles.errorDesc}
                        className="text-center text-[--color-text-subtle]"
                    >
                        {t('market_list_error_network_retry')}
                    </Text>
                </View>
            </View>
        )
    }

    if (!items.length) {
        return (
            <View className="flex-1">
                {header}
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText} className="text-center text-[#7C7C80]">
                        {emptyText}
                    </Text>
                </View>
            </View>
        )
    }

    return (
        <View className="flex-1">
            {header}

            {scrollEnabled ? (
                <FlatList
                    data={items}
                    keyExtractor={(item) => item.symbol}
                    renderItem={renderItem}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={contentContainerStyle}
                    removeClippedSubviews={false}
                    initialNumToRender={12}
                    maxToRenderPerBatch={10}
                    windowSize={10}
                    updateCellsBatchingPeriod={50}
                    // scrollEnabled={scrollEnabled}
                />
            ) : (
                <View style={contentContainerStyle}>
                    {items.map((item) => (
                        <MarketRow
                            key={item.symbol}
                            item={item}
                            activeCategoryKey={activeCategoryKey}
                        />
                    ))}
                </View>
            )}
        </View>
    )
}
