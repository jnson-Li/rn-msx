import React from 'react'
import type { MarketRowItem } from '@/types/market'
import MarketList from '@/components/market/MarketList'
import { useMiniTickerQuoteMap } from '@/features/market/realtime/useMiniTickerQuoteMap'
import { useMarketWsQuoteEnabled } from '@/features/market/realtime/useMarketWsQuoteEnabled'
import { getMarketListItemKey } from '@/utils/marketListItemKey'

type MarketListProps = React.ComponentProps<typeof MarketList>

type Props = Omit<MarketListProps, 'quoteMap'> & {
    items: MarketRowItem[]
}

/** 列表固定走 miniTickerStore 的 quoteMap 覆盖（见 marketQuoteConfig）。 */
export default function MarketListWithLiveQuotes({ items, activeCategoryKey, ...rest }: Props) {
    const isWsQuoteEnabled = useMarketWsQuoteEnabled()
    const liveQuoteMap = useMiniTickerQuoteMap(
        items,
        getMarketListItemKey,
        isWsQuoteEnabled,
        activeCategoryKey,
    )

    return (
        <MarketList
            items={items}
            activeCategoryKey={activeCategoryKey}
            quoteMap={isWsQuoteEnabled ? liveQuoteMap : undefined}
            {...rest}
        />
    )
}
