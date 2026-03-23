import React, { useEffect } from 'react'
import { View } from 'react-native'
import { useDispatch } from 'react-redux'
import { useNavigation } from '@react-navigation/native'
import type { AppDispatch } from '@/store'
import HomeMarketSection from '@/components/market/HomeMarketSection'
import HomeAnnouncementSection, { type AnnouncementItem } from './HomeAnnouncementSection'
import { getFavoriteRecommendList, getUserFavorites } from '@/api/favorite'
import { setRecommendList, replaceFavoriteSymbols } from '@/store/slices/favorite-slice'
import { setSceneActiveCategory, setSceneActiveMainTab } from '@/store/slices/market-slice'

const mockAnnouncements: AnnouncementItem[] = [
    {
        id: '1',
        title: 'MSX Announcement Regarding the Discontinuation of RSS3, MEMEFI, GHST, and RIO Spot Products',
        time: '2026/03/12 01:00',
    },
    {
        id: '2',
        title: "Announcement Regarding MSX's Adjustment of USDG Annualized Rewards",
        time: '2026/03/12 01:00',
    },
    {
        id: '3',
        title: "Update on MSX's Upcoming Feature Enhancements and User Experience Improvements",
        time: '2026/03/13 10:00',
    },
]

export default function HomeScreenMarketBlock() {
    const dispatch = useDispatch<AppDispatch>()
    const navigation = useNavigation<any>()

    useEffect(() => {
        const bootstrapFavorites = async () => {
            const [recommendRes, favoritesRes] = await Promise.all([
                getFavoriteRecommendList(),
                getUserFavorites(),
            ])
            console.log('[ recommendRes ] >', recommendRes.data.list[0])
            dispatch(
                setRecommendList(
                    (recommendRes.data.list ?? []).map((item) => ({
                        symbol: item.symbol,
                        name: item.name ?? item.symbol,
                        quoteSymbol: '/USDT',
                        type: Number(item.type ?? item.favoriteType ?? item.product ?? 1),
                        selected: true,
                    })),
                ),
            )
            console.log('[ favoritesRes ] >', recommendRes.data.list[0])
            dispatch(replaceFavoriteSymbols(favoritesRes.data.symbols ?? []))
        }

        bootstrapFavorites()
    }, [dispatch])

    return (
        <View className="flex-1 pb-10 mt-6">
            <View className="flex-1">
                <HomeMarketSection
                    onPressViewMoreFavorites={() => {
                        navigation.navigate('MarketPage', { initialTab: 'favorites' })
                    }}
                    onPressViewMoreRanking={(tab, category) => {
                        dispatch(setSceneActiveMainTab({ scene: 'ranking', tab }))
                        dispatch(
                            setSceneActiveCategory({
                                scene: 'ranking',
                                tab,
                                category,
                            }),
                        )

                        navigation.navigate('RankingScreen', {
                            initialTab: tab,
                            initialCategory: category,
                        })
                    }}
                />
            </View>
            {/* <View className="mt-10">
                <HomeAnnouncementSection
                    list={mockAnnouncements}
                    onPressItem={(item: any) => {
                        console.log('announcement click', item)
                    }}
                    onPressMore={() => {
                        console.log('announcement more')
                    }}
                />
            </View> */}
        </View>
    )
}
