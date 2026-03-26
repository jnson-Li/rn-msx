import React, { memo } from 'react'
import { FlatList, ListRenderItem, Text, Pressable, View } from 'react-native'
import type { MarketRowItem, SortState } from '@/types/market'
import MarketSkeletonList from './MarketSkeletonList'
import { t } from 'i18next'
import { truncateDecimals2 } from '@/utils/utils'
import Blurred3DBadge from '../Blurred3DImage'
import navigation from '@/navigation/navigation'
import NetworkError from '@/assets/icon/NetworkError'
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

function SortArrow({ active, order }: { active: boolean; order: 'asc' | 'desc' | null }) {
    return (
        <View className="ml-1">
            <Text
                className={`text-[10px] leading-[10px] ${
                    active && order === 'desc' ? 'text-white' : 'text-[#555]'
                }`}
            >
                ▲
            </Text>
            <Text
                className={`text-[10px] leading-[10px] ${
                    active && order === 'asc' ? 'text-white' : 'text-[#555]'
                }`}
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
    const showSpotQuote = activeCategoryKey === 'rwa' || activeCategoryKey === 'rwa_futures'
    const hideContractTag =
        activeCategoryKey === 'rwa_futures' || activeCategoryKey === 'crypto_futures'

    const badgeClass = isFlat ? 'bg-[#A3A3A3]' : isUp ? 'bg-[#00C805]' : 'bg-[#FF5000]'

    const priceText = `$${truncateDecimals2(price, 2)}`
    const changeText = `${todaysChangePerc > 0 ? '+' : ''}${truncateDecimals2(todaysChangePerc, 2)}%`

    return (
        <Pressable
            className="flex-row items-center h-[50px]"
            onPress={() => {
                if (!hideContractTag) return
                navigation.navigate('BottomTabs', {
                    screen: 'ContractPage',
                    params: { symbol: item.symbol },
                })
            }}
        >
            <View className="mr-3 h-[28px] w-[28px] items-center justify-center rounded-full bg-[#1C1C1E]">
                <Blurred3DBadge
                    src={item.icon}
                    symbol={item.symbol}
                    product={item.product}
                    containerSize={28}
                    size={20}
                />
            </View>

            <View className="flex-1 pr-3">
                <View className="flex-row items-center">
                    <Text className="text-[14px] font-medium text-[--color-text]">
                        {item.symbol}
                    </Text>
                    {showSpotQuote && (
                        <Text className="text-[14px] font-medium text-[--color-text]">.M</Text>
                    )}
                    {!hideContractTag ? null : (
                        <View
                            className="px-[4px] ml-1 rounded-[4px]"
                            style={{ backgroundColor: 'rgba(254, 174, 43, 0.20)' }}
                        >
                            <Text className="text-[#FEAE2B] text-center text-[12px] font-[400]">
                                {t('trade_pricelist_subtab_perpetual')}
                            </Text>
                        </View>
                    )}
                </View>
            </View>

            <Text className="text-right text-[14px] font-medium text-[--color-text]">
                {priceText}
            </Text>

            <View
                className={` min-w-[72px] items-center rounded-[4px] py-1  ${badgeClass}`}
                style={{ marginLeft: 24 }}
            >
                <Text className="text-[14px] font-[500] text-[--bg-color]">{changeText}</Text>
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
        <View className="flex-row items-center px-1 mb-2">
            <Text className={`text-[12px] flex-1 text-[--color-text-subtle]`}>
                {t('swaptrade_market_item_name')}
            </Text>

            <Pressable
                // onPress={onPressSortPrice}
                className="w-[96px] flex-row items-center justify-end"
            >
                <Text className={`text-[12px] text-[--color-text-subtle]`}>
                    {t('stonks_latest_price')}
                </Text>
                {/* <SortArrow
                    active={sortState.field === 'lastPrice'}
                    order={sortState.field === 'lastPrice' ? sortState.order : null}
                /> */}
            </Pressable>

            <Pressable
                // onPress={onPressSortChange}
                className="flex-row items-center justify-end "
                style={{ width: 92 }}
            >
                <Text className={`text-[12px] text-[--color-text-subtle]`}>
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
                <View className="flex-col items-center justify-center w-full gap-2 py-8">
                    <NetworkError size={100} />
                    <Text className="text-center text-[16px] text-[--color-text]">
                        {t('market_list_error_title')}
                    </Text>
                    <Text className="text-center text-[12px] text-[--color-text-subtle]">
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
                <View className="py-8">
                    <Text className="text-center text-[14px] text-[#7C7C80]">{emptyText}</Text>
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
