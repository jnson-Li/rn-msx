import React, { memo } from 'react'
import { FlatList, ListRenderItem, Pressable, StyleSheet, View } from 'react-native'
import type { MarketRowItem, SortState } from '@/types/market'
import MarketSkeletonList from './MarketSkeletonList'
import { t } from 'i18next'
import { truncateDecimals2 } from '@/utils/utils'
import Blurred3DBadge from '../Blurred3DImage'
import navigation from '@/navigation/navigation'
import NetworkError from '@/assets/icon/NetworkError'
import AppButton from '../AppButton'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import AppText from '@/components/AppText'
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
    onPressMore?: () => void
    showEmptyActionButton?: boolean
    shouldDisableItemPress?: () => boolean
}

const scaleUp = (size: number) => proportionalScale(size)
const scaleUpVertical = (size: number) => proportionalVerticalScale(size)
const scaleUpFont = (size: number) => proportionalFontScale(size)

const styles = StyleSheet.create({
    sortArrowContainer: {
        marginLeft: scaleUp(4),
    },
    sortArrowText: {
        fontSize: scaleUpFont(11),
        lineHeight: scaleUpFont(11),
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: scaleUpVertical(56),
        paddingVertical: scaleUpVertical(7),
    },
    iconWrapper: {
        width: scaleUp(32),
        height: scaleUp(32),
        marginRight: scaleUp(8),
        borderRadius: scaleUp(999),
        overflow: 'visible',
    },
    symbolContainer: {
        flex: 1,
        paddingRight: scaleUp(14),
    },
    symbolRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    symbolText: {
        fontSize: scaleUpFont(15),
        lineHeight: scaleUpFont(20),
    },
    contractTag: {
        marginLeft: scaleUp(5),
        paddingHorizontal: scaleUp(5),
        borderRadius: scaleUp(5),
    },
    contractTagText: {
        fontSize: scaleUpFont(13),
        lineHeight: scaleUpFont(17),
    },
    priceText: {
        fontSize: scaleUpFont(15),
        lineHeight: scaleUpFont(20),
    },
    changeBadge: {
        minWidth: scaleUp(74),
        marginLeft: scaleUp(20),
        borderRadius: scaleUp(5),
        paddingVertical: scaleUpVertical(5),
    },
    changeText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
    },
    headerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: scaleUpVertical(10),
    },
    headerText: {
        fontSize: scaleUpFont(13),
        lineHeight: scaleUpFont(17),
    },
    headerName: {
        flex: 1,
    },
    headerPrice: {
        width: scaleUp(108),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    headerChange: {
        width: scaleUp(90),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    statusContainer: {
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        gap: scaleUpVertical(10),
        paddingVertical: scaleUpVertical(36),
    },
    errorTitle: {
        fontSize: scaleUpFont(17),
        lineHeight: scaleUpFont(24),
    },
    errorDesc: {
        fontSize: scaleUpFont(13),
        lineHeight: scaleUpFont(19),
    },
    emptyContainer: {
        paddingVertical: scaleUpVertical(36),
    },
    emptyText: {
        fontSize: scaleUpFont(15),
        lineHeight: scaleUpFont(22),
    },
    noDataText: {
        fontSize: scaleUpFont(16),
        lineHeight: scaleUpFont(19),
    },
    noDataText2: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
        width: scaleUp(200),
    },
    moreButton: {
        height: proportionalVerticalScale(40),
        paddingHorizontal: scaleUp(32),
        marginTop: scaleUp(20),
    },
    moreButtonText: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
    },
})

function SortArrow({ active, order }: { active: boolean; order: 'asc' | 'desc' | null }) {
    return (
        <View style={styles.sortArrowContainer}>
            <AppText
                style={styles.sortArrowText}
                className={active && order === 'desc' ? 'text-white' : 'text-[#555]'}
                fontFamily="regular"
            >
                ▲
            </AppText>
            <AppText
                style={styles.sortArrowText}
                className={active && order === 'asc' ? 'text-white' : 'text-[#555]'}
                fontFamily="regular"
            >
                ▼
            </AppText>
        </View>
    )
}

const MarketRow = memo(function MarketRow({
    item,
    activeCategoryKey,
    shouldDisableItemPress,
}: {
    item: MarketRowItem
    activeCategoryKey?: string
    shouldDisableItemPress?: () => boolean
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

    const priceText = `$${price}`
    const changeText = `${todaysChangePerc > 0 ? '+' : ''}${truncateDecimals2(todaysChangePerc, 2)}%`

    return (
        <Pressable
            style={styles.row}
            onPress={() => {
                if (shouldDisableItemPress?.()) return
                if (activeCategoryKey === 'crypto') return
                if (item.product === 1) {
                    navigation.navigate('Stonks100ChartDetailsV2', {
                        symbol: item.symbol,
                    })
                } else {
                    navigation.navigate('ContractDetails', { symbol: item.symbol })
                }
            }}
        >
            <View
                className="items-center justify-center bg-[--color-background-primary100]"
                style={styles.iconWrapper}
            >
                <Blurred3DBadge
                    src={item.icon}
                    symbol={item.symbol}
                    product={item.product}
                    containerSize={scaleUp(30)}
                    size={scaleUp(22)}
                />
            </View>

            <View style={styles.symbolContainer}>
                <View style={styles.symbolRow}>
                    <AppText
                        style={styles.symbolText}
                        className="font-medium text-[--color-text]"
                        fontFamily="medium"
                        useFontForAllLanguages
                    >
                        {displaySymbol}
                    </AppText>
                    {item.product === 1 && (
                        <View className="flex flex-row items-center justify-center">
                            <AppText
                                style={styles.symbolText}
                                className="font-medium text-[--color-text]"
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                .M
                            </AppText>
                            <AppText
                                style={styles.contractTagText}
                                className="text-center font-[500] ml-1 text-[--color-text-subtle]"
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                / USDT
                            </AppText>
                        </View>
                    )}
                    {item.product === 3 && activeCategoryKey === 'crypto' && (
                        <AppText
                            style={styles.contractTagText}
                            className="text-center font-[500] ml-1 text-[--color-text-subtle]"
                            fontFamily="medium"
                            useFontForAllLanguages
                        >
                            / USDT
                        </AppText>
                    )}
                    {item.product === 3 && activeCategoryKey === 'all' && (
                        <View
                            style={[
                                styles.contractTag,
                                { backgroundColor: 'rgba(254, 174, 43, 0.16)' },
                            ]}
                        >
                            <AppText
                                style={styles.contractTagText}
                                className="text-center font-[400] text-[#EC980E]"
                                fontFamily="regular"
                            >
                                {t('trade_pricelist_subtab_perpetual')}
                            </AppText>
                        </View>
                    )}
                    {item.product === 2 && (
                        <View className="flex flex-row items-center justify-center">
                            <AppText
                                style={styles.symbolText}
                                className="font-medium text-[--color-text]"
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                USDT
                            </AppText>
                            <View
                                style={[
                                    styles.contractTag,
                                    { backgroundColor: 'rgba(254, 174, 43, 0.16)' },
                                ]}
                            >
                                <AppText
                                    style={styles.contractTagText}
                                    className="text-center font-[400] text-[#EC980E]"
                                    fontFamily="regular"
                                >
                                    {t('trade_pricelist_subtab_perpetual')}
                                </AppText>
                            </View>
                        </View>
                    )}
                    {item.product === 3 && activeCategoryKey === 'crypto_futures' && (
                        <View
                            style={[
                                styles.contractTag,
                                { backgroundColor: 'rgba(254, 174, 43, 0.16)' },
                            ]}
                        >
                            <AppText
                                style={styles.contractTagText}
                                className="text-center font-[400] text-[#EC980E]"
                                fontFamily="regular"
                            >
                                {t('trade_pricelist_subtab_perpetual')}
                            </AppText>
                        </View>
                    )}
                </View>
            </View>

            <AppText
                style={styles.priceText}
                className="text-right font-medium text-[--color-text]"
                fontFamily="medium"
                useFontForAllLanguages
            >
                {priceText}
            </AppText>

            <View className={`items-center ${badgeClass}`} style={styles.changeBadge}>
                <AppText
                    style={styles.changeText}
                    className="font-[500] text-[--bg-color]"
                    fontFamily="medium"
                    useFontForAllLanguages
                >
                    {changeText}
                </AppText>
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
            <AppText
                style={[styles.headerText, styles.headerName]}
                className="text-[--color-text-subtle]"
                fontFamily="regular"
            >
                {t('swaptrade_market_item_name')}
            </AppText>

            <Pressable
                // onPress={onPressSortPrice}
                style={styles.headerPrice}
            >
                <AppText
                    style={styles.headerText}
                    className="text-[--color-text-subtle]"
                    fontFamily="regular"
                >
                    {t('stonks_latest_price')}
                </AppText>
                {/* <SortArrow
                    active={sortState.field === 'lastPrice'}
                    order={sortState.field === 'lastPrice' ? sortState.order : null}
                /> */}
            </Pressable>

            <Pressable
                // onPress={onPressSortChange}
                style={styles.headerChange}
            >
                <AppText
                    style={styles.headerText}
                    className="text-[--color-text-subtle] text-end"
                    fontFamily="regular"
                >
                    {t('market_today_change')}
                </AppText>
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
    onPressMore,
    showEmptyActionButton = false,
    shouldDisableItemPress,
}: Props) {
    // const displayItems = useMemo(() => {
    //     if (typeof limit === 'number') return items.slice(0, limit)
    //     return items
    // }, [items, limit])

    const renderItem: ListRenderItem<MarketRowItem> = ({ item }) => {
        return (
            <MarketRow
                item={item}
                activeCategoryKey={activeCategoryKey}
                shouldDisableItemPress={shouldDisableItemPress}
            />
        )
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
                    <NetworkError size={scaleUp(112)} />
                    <AppText
                        style={styles.errorTitle}
                        className="text-center text-[--color-text]"
                        fontFamily="regular"
                    >
                        {t('market_list_error_title')}
                    </AppText>
                    <AppText
                        style={styles.errorDesc}
                        className="text-center text-[--color-text-subtle]"
                        fontFamily="regular"
                    >
                        {t('market_list_error_network_retry')}
                    </AppText>
                </View>
            </View>
        )
    }

    if (!items.length) {
        return (
            <View className="flex-col items-center justify-center flex-1 py-6">
                <NoDataIcon size={96} fill={''} />
                <AppText
                    className="text-[16px] font-[400] text-center text-[--color-text] mt-[20px]"
                    style={styles.noDataText}
                    fontFamily="regular"
                >
                    {t('market_empty_title')}
                </AppText>
                <AppText
                    className="text-[12px] font-[400] text-center  text-[--color-text-subtle] mt-[8px]"
                    style={styles.noDataText2}
                    fontFamily="regular"
                >
                    {t('market_empty_no_pairs')}
                </AppText>
                {showEmptyActionButton ? (
                    <AppButton
                        className="rounded-full"
                        style={styles.moreButton}
                        textStyle={styles.moreButtonText}
                        onPress={onPressMore}
                        type="gray"
                    >
                        {t('market_empty_add_to_favorites')}
                    </AppButton>
                ) : null}
            </View>
        )
    }

    return (
        <View className="flex-1">
            {header}

            {scrollEnabled ? (
                <FlatList
                    data={items}
                    keyExtractor={(item) => item.symbol + item.product}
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
                            key={item.symbol + item.product}
                            item={item}
                            activeCategoryKey={activeCategoryKey}
                            shouldDisableItemPress={shouldDisableItemPress}
                        />
                    ))}
                </View>
            )}
        </View>
    )
}
