import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { useEffect, useRef, useState } from 'react'
import { View, Pressable, FlatList, ActivityIndicator } from 'react-native'
import { useNavigation } from '@react-navigation/core'
import SkeletonLoading from 'expo-skeleton-loading'
import { useSelector } from 'react-redux'
import { getAnnouncementPage } from '@/api/announcement'
import { jsTheme } from '@/theme/jstheme'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import AppText from '@/components/AppText'

const PAGE_SIZE = 10
const SECONDS_TIMESTAMP_MAX = 1e11

const toMillis = (value) => {
    if (value == null || value === '') return null

    const timestamp = Number(value)
    if (!Number.isFinite(timestamp)) return value

    return timestamp > 0 && timestamp < SECONDS_TIMESTAMP_MAX ? timestamp * 1000 : timestamp
}

const normalizeAnnouncement = (item = {}) => ({
    ...item,
    uniqueId: item.uniqueId,
    actualTitle: item.actualTitle ?? item.title ?? '',
    actualSmallTitle: item.actualSmallTitle ?? item.smallTitle ?? '',
    ctime: toMillis(item.ctime ?? item.publishTime),
})

const dedupeAnnouncementsById = (list) => {
    const seen = new Set()

    return list.filter((item) => {
        const key = String(item?.uniqueId ?? '')
        if (!key || seen.has(key)) {
            return false
        }
        seen.add(key)
        return true
    })
}

const Announcement = () => {
    const { t, i18n } = useTranslation()
    const [announcementList, setAnnouncementList] = useState([])
    const [hasMore, setHasMore] = useState(true)
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [loadMoreLoading, setLoadMoreLoading] = useState(false)
    const [loadMoreError, setLoadMoreError] = useState(false)
    const navigation = useNavigation()
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]
    const pageRef = useRef(1)
    const hasMoreRef = useRef(true)
    const loadMoreLockRef = useRef(false)
    const insets = useSafeAreaInsets()
    const formatAnnouncementTime = (timestamp) => {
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

    const getAnnouncements = async ({ pageNo = 1, append = false, isRefresh = false } = {}) => {
        if (pageNo === 1 && !isRefresh) {
            setLoading(true)
        }
        if (pageNo > 1) {
            setLoadMoreLoading(true)
            setLoadMoreError(false)
        }

        try {
            const res = await getAnnouncementPage({
                lang: i18n.language,
                pageIndex: pageNo,
                contentType: 2,
                pageSize: PAGE_SIZE,
            })
            if (res?.extra?.code === 0) {
                const nextList = (res.data?.list ?? []).map(normalizeAnnouncement)
                const total = Number(res.data?.total ?? res.data?.count ?? 0)
                const currentPage = Number(res.data?.pageIndex ?? pageNo)
                const currentPageSize = Number(res.data?.pageSize ?? PAGE_SIZE)
                const nextHasMore = total > currentPage * currentPageSize

                pageRef.current = currentPage
                hasMoreRef.current = nextHasMore
                setHasMore(nextHasMore)
                setLoadMoreError(false)
                setAnnouncementList((prev) =>
                    append
                        ? dedupeAnnouncementsById([...prev, ...nextList])
                        : dedupeAnnouncementsById(nextList),
                )
            }
        } catch (error) {
            console.error('Error fetching announcements:', error)
            if (!append) {
                setAnnouncementList([])
                hasMoreRef.current = false
                setHasMore(false)
                setLoadMoreError(false)
            } else {
                setLoadMoreError(true)
            }
        } finally {
            loadMoreLockRef.current = false
            setLoading(false)
            setRefreshing(false)
            setLoadMoreLoading(false)
        }
    }

    useEffect(() => {
        getAnnouncements({ pageNo: 1 })
    }, [i18n.language])

    const handleRefresh = () => {
        setRefreshing(true)
        pageRef.current = 1
        hasMoreRef.current = true
        loadMoreLockRef.current = false
        setHasMore(true)
        setLoadMoreError(false)
        getAnnouncements({ pageNo: 1, isRefresh: true })
    }

    const handleLoadMore = () => {
        if (
            loading ||
            refreshing ||
            loadMoreLoading ||
            loadMoreLockRef.current ||
            !hasMoreRef.current ||
            announcementList.length < PAGE_SIZE
        ) {
            return
        }

        loadMoreLockRef.current = true
        getAnnouncements({ pageNo: pageRef.current + 1, append: true })
    }

    const handleDetails = (uniqueId) => {
        navigation.navigate('AnnouncementDetails', { uniqueId })
    }

    const renderFooter = () => {
        if (loadMoreLoading) {
            return (
                <View className="items-center justify-center py-4">
                    <ActivityIndicator size="small" color={colors.colorTextWeak} />
                </View>
            )
        }

        if (loadMoreError && announcementList.length > 0) {
            return (
                <Pressable className="items-center justify-center py-4" onPress={handleLoadMore}>
                    <AppText
                        className="text-[12px]"
                        style={{ color: colors.colorTextWeak }}
                        fontFamily="regular"
                    >
                        {t('market_list_error_network_retry')}
                    </AppText>
                    <AppText
                        className="text-[13px] mt-1"
                        style={{ color: colors.colorText }}
                        fontFamily="regular"
                    >
                        {t('camera_permission_retry')}
                    </AppText>
                </Pressable>
            )
        }

        if (!hasMore && announcementList.length > 0) {
            return (
                <View className="items-center justify-center py-4">
                    <AppText
                        className="text-[12px]"
                        style={{ color: colors.colorTextWeak }}
                        fontFamily="regular"
                    >
                        {t('no_more_data')}
                    </AppText>
                </View>
            )
        }

        return <View className="h-6" />
    }

    if (loading) {
        return (
            <View
                style={{
                    flex: 1,
                    padding: 16,
                }}
            >
                <FlatList
                    data={[1, 2, 3, 4, 5, 6]}
                    renderItem={() => (
                        <SkeletonLoading
                            background={theme === 'light' ? '#d9d9d9' : '#555555'}
                            highlight={theme === 'light' ? '#ffffff' : '#666666'}
                        >
                            <View className="w-full gap-3 mt-6">
                                <View className="w-full h-6 rounded bg-[--color-background-primary100]" />
                                <View className="w-full h-5 rounded bg-[--color-background-primary100]" />
                                <View className="w-32 h-4 rounded bg-[--color-background-primary100]" />
                            </View>
                        </SkeletonLoading>
                    )}
                    keyExtractor={(item, index) => `${item}-${index}`}
                    showsVerticalScrollIndicator={false}
                />
            </View>
        )
    }

    return (
        <View
            style={{
                flex: 1,
                paddingHorizontal: 16,
                paddingTop: 16,
                paddingBottom: insets.bottom + 16,
            }}
        >
            <FlatList
                data={announcementList}
                keyExtractor={(item) => String(item.uniqueId)}
                renderItem={({ item }) => (
                    <Pressable className="py-5 " onPress={() => handleDetails(item.uniqueId)}>
                        <AppText
                            className="text-[--color-text] text-[16px] font-medium"
                            fontFamily="medium"
                        >
                            {item.actualTitle}
                        </AppText>
                        {!!item.actualSmallTitle && (
                            <AppText
                                className="text-[--color-text-weak] text-[13px] mt-3"
                                numberOfLines={2}
                                fontFamily="regular"
                            >
                                {item.actualSmallTitle}
                            </AppText>
                        )}
                        <AppText
                            className="text-[--color-text-weak] text-[12px] mt-3"
                            fontFamily="regular"
                            useFontForAllLanguages
                        >
                            {formatAnnouncementTime(item.ctime)}
                        </AppText>
                    </Pressable>
                )}
                onRefresh={handleRefresh}
                refreshing={refreshing}
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.2}
                showsVerticalScrollIndicator={false}
                ListFooterComponent={renderFooter}
            />
        </View>
    )
}

export default Announcement
