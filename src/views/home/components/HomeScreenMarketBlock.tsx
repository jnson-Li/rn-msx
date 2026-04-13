import React, { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useDispatch } from 'react-redux'
import { useNavigation } from '@react-navigation/native'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import type { AppDispatch } from '@/store'
import HomeMarketSection from '@/components/market/HomeMarketSection'
import HomeAnnouncementSection, { type AnnouncementItem } from './HomeAnnouncementSection'
import { getFavoriteRecommendList } from '@/api/favorite'
import { getAnnouncementPage } from '@/api/announcement'
import { setRecommendList } from '@/store/slices/favorite-slice'
import { setSceneActiveCategory, setSceneActiveMainTab } from '@/store/slices/market-slice'
import useFavoriteMarketCacheRefresh from '@/hooks/useFavoriteMarketCacheRefresh'
import { proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'

const ANNOUNCEMENT_PREVIEW_SIZE = 3

const styles = StyleSheet.create({
    container: {
        paddingBottom: proportionalVerticalScale(44),
        marginTop: proportionalVerticalScale(28),
    },
    announcement: {
        marginTop: proportionalVerticalScale(24),

        paddingHorizontal: proportionalScale(16),
    },
})

interface Props {
    refreshKey?: number
    onPressOpenSearch?: () => void
}

export default function HomeScreenMarketBlock({ refreshKey, onPressOpenSearch }: Props) {
    const dispatch = useDispatch<AppDispatch>()
    const navigation = useNavigation<any>()
    const { t, i18n } = useTranslation()
    const [announcementList, setAnnouncementList] = useState<AnnouncementItem[]>([])
    const [announcementLoading, setAnnouncementLoading] = useState(true)

    useFavoriteMarketCacheRefresh({ scenes: ['home'], refreshKey, watchAuthChange: false })

    const formatAnnouncementTime = (timestamp?: number) => {
        if (!timestamp) return ''

        const now = dayjs()
        const publishTime = dayjs(timestamp)
        const hoursDiff = now.diff(publishTime, 'hour')

        if (hoursDiff < 24) {
            if (hoursDiff === 0) {
                return t('stonks_mypoint_just_now')
            }
            return `${hoursDiff}${t('stonks_mypoint_hours_ago')}`
        }

        return publishTime.format('YYYY-MM-DD HH:mm')
    }

    useEffect(() => {
        const bootstrapFavorites = async () => {
            try {
                const recommendRes = await getFavoriteRecommendList()
                console.log('[ recommendRes ] >', recommendRes.data.list.length)
                dispatch(
                    setRecommendList(
                        (recommendRes.data.list ?? []).map((item, index) => ({
                            icon: item.icon ?? '',
                            symbol: item.symbol,
                            name: item.name ?? item.symbol,
                            quoteSymbol: '/USDT',
                            product: item.product,
                            type: Number(item.product ?? item.favoriteType ?? 1),
                            selected: index < 8,
                        })),
                    ),
                )
            } catch (error) {
                console.error('Failed to bootstrap favorites:', error)
            }
        }

        bootstrapFavorites()
    }, [dispatch])

    useEffect(() => {
        const loadAnnouncementPreview = async () => {
            setAnnouncementLoading(true)
            try {
                const res: any = await getAnnouncementPage({
                    lang: i18n.language,
                    pageIndex: 1,
                    pageSize: 10,
                    classKey: 'system_msg',
                })
                console.log('[ getAnnouncementPageres ] >', res)
                if (res?.extra?.code === 0) {
                    setAnnouncementList(
                        (res.data?.list ?? [])
                            .slice(0, ANNOUNCEMENT_PREVIEW_SIZE)
                            .map((item: any) => ({
                                id: String(item.id),
                                title: item.actualTitle ?? '',
                                time: formatAnnouncementTime(item.ctime),
                            })),
                    )
                }
            } catch (error) {
                console.error('Failed to load announcement preview:', error)
                setAnnouncementList([])
            } finally {
                setAnnouncementLoading(false)
            }
        }

        loadAnnouncementPreview()
    }, [i18n.language])

    return (
        <View className="flex-1" style={styles.container}>
            <View className="flex-1">
                <HomeMarketSection
                    onPressViewMoreFavorites={() => {
                        navigation.navigate('MarketPage', { initialTab: 'favorites' })
                    }}
                    onPressOpenSearch={onPressOpenSearch}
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
            <View style={styles.announcement}>
                <HomeAnnouncementSection
                    list={announcementList}
                    loading={announcementLoading}
                    onPressItem={(item) => {
                        navigation.navigate('AnnouncementDetails', { id: Number(item.id) })
                    }}
                    onPressMore={() => {
                        navigation.navigate('Announcement')
                    }}
                />
            </View>
        </View>
    )
}
