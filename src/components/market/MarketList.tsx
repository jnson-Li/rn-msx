import React from 'react'
import { FlatList, ListRenderItem, Pressable, Text, View } from 'react-native'
import type { MarketRowItem, SortState } from '@/types/market'
import MarketSkeletonList from './MarketSkeletonList'
import { t } from 'i18next'
import { truncateDecimals2 } from '@/utils/utils'
import Blurred3DBadge from '../Blurred3DImage'
interface Props {
    scrollEnabled?: boolean
    items: MarketRowItem[]
    loading: boolean
    error: string | null
    limit?: number
    showHeader?: boolean
    sortState?: SortState
    onPressSortPrice?: () => void
    onPressSortChange?: () => void
    emptyText?: string
    contentContainerStyle?: object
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

function MarketRow({ item }: { item: MarketRowItem }) {
    const price = Number(item.price ?? 0)
    const todaysChangePerc = Number(item.todaysChangePerc ?? 0)
    const isUp = todaysChangePerc > 0
    const isFlat = todaysChangePerc === 0

    const badgeClass = isFlat ? 'bg-[#A3A3A3]' : isUp ? 'bg-[#00C805]' : 'bg-[#FF5000]'

    const priceText = `$${truncateDecimals2(price, 2)}`
    const changeText = `${todaysChangePerc > 0 ? '+' : ''}${truncateDecimals2(todaysChangePerc, 2)}%`

    return (
        <View className="flex-row items-center h-[50px]">
            <View className="mr-3 h-[28px] w-[28px] items-center justify-center rounded-full bg-[#1C1C1E]">
                <Blurred3DBadge src={item.icon} symbol={item.symbol} containerSize={28} size={20} />
            </View>

            <View className="flex-1 pr-3">
                <View className="flex-row items-center">
                    <Text className="text-[14px] font-medium text-[--color-text]">
                        {item.symbol}
                    </Text>
                    <Text className="ml-1 text-[12px] text-[--color-text-subtle]">/USDT</Text>
                </View>
            </View>

            <Text className="text-right text-[14px] font-medium text-[--color-text]">
                {priceText}
            </Text>

            <View
                className={` min-w-[72px] items-center rounded-[4px] py-1  ${badgeClass}`}
                style={{ marginLeft: 24 }}
            >
                <Text className="text-[14px] font-[500] text-black">{changeText}</Text>
            </View>
        </View>
    )
}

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
            <Text className="flex-1 text-[13px] text-[#6E6E73]">
                {t('swaptrade_market_item_name')}
            </Text>

            <Pressable
                onPress={onPressSortPrice}
                className="w-[96px] flex-row items-center justify-end"
            >
                <Text
                    className={`text-[13px] ${
                        sortState.field === 'lastPrice' ? 'text-white' : 'text-[#6E6E73]'
                    }`}
                >
                    {t('stonks_latest_price')}
                </Text>
                {/* <SortArrow
                    active={sortState.field === 'lastPrice'}
                    order={sortState.field === 'lastPrice' ? sortState.order : null}
                /> */}
            </Pressable>

            <Pressable
                onPress={onPressSortChange}
                className="flex-row items-center justify-end "
                style={{ width: 92 }}
            >
                <Text
                    className={`text-[13px] ${
                        sortState.field === 'changePct' ? 'text-white' : 'text-[#6E6E73]'
                    }`}
                >
                    Today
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
    limit,
    showHeader = true,
    sortState = { field: null, order: null },
    onPressSortPrice,
    onPressSortChange,
    emptyText = 'No data',
    contentContainerStyle,
}: Props) {
    // const displayItems = useMemo(() => {
    //     if (typeof limit === 'number') return items.slice(0, limit)
    //     return items
    // }, [items, limit])

    const renderItem: ListRenderItem<MarketRowItem> = ({ item }) => {
        return <MarketRow item={item} />
    }

    if (loading && items.length === 0) {
        return <MarketSkeletonList rows={typeof limit === 'number' ? limit : 7} />
    }

    if (error && items.length === 0) {
        return (
            <View className="py-8">
                <Text className="text-center text-[14px] text-[#FF6A6A]">{error}</Text>
            </View>
        )
    }

    if (!items.length) {
        return (
            <View className="py-8">
                <Text className="text-center text-[14px] text-[#7C7C80]">{emptyText}</Text>
            </View>
        )
    }

    return (
        <View className="flex-1">
            <MarketListHeader
                showHeader={showHeader}
                sortState={sortState}
                onPressSortPrice={onPressSortPrice}
                onPressSortChange={onPressSortChange}
            />

            {scrollEnabled ? (
                <FlatList
                    data={items}
                    keyExtractor={(item, index) => `${item.symbol}-${index}`}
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
                    {items.map((item, index) => (
                        <MarketRow key={`${item.symbol}-${index}`} item={item} />
                    ))}
                </View>
            )}
        </View>
    )
}
