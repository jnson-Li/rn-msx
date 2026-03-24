import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { useEffect, useRef, useState } from 'react'
import { Text, View, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native'
import { useNavigation } from '@react-navigation/core'
import SkeletonLoading from 'expo-skeleton-loading'
import { useSelector } from 'react-redux'
import { getAnnouncementPage } from '@/api/announcement'
import { jsTheme } from '@/theme/jstheme'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

const PAGE_SIZE = 10

const dedupeAnnouncementsById = (list) => {
    const seen = new Set()

    return list.filter((item) => {
        const key = String(item?.id ?? '')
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
    const [page, setPage] = useState(1)
    const [hasMore, setHasMore] = useState(true)
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [loadMoreLoading, setLoadMoreLoading] = useState(false)
    const navigation = useNavigation()
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]
    const pageRef = useRef(1)
    const hasMoreRef = useRef(true)
    const loadMoreLockRef = useRef(false)
    const onEndReachedDuringMomentumRef = useRef(true)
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
        }

        try {
            const res = await getAnnouncementPage({
                lang: i18n.language,
                pageIndex: pageNo,
                pageSize: PAGE_SIZE,
                classKey: 'system_msg',
            })

            if (res?.extra?.code === 0) {
                const nextList = res.data?.list ?? []
                const total = Number(res.data?.count ?? 0)
                const currentPage = Number(res.data?.pageIndex ?? pageNo)
                const currentPageSize = Number(res.data?.pageSize ?? PAGE_SIZE)
                const nextHasMore = total > currentPage * currentPageSize

                pageRef.current = currentPage
                hasMoreRef.current = nextHasMore
                setPage(currentPage)
                setHasMore(nextHasMore)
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
            }
            hasMoreRef.current = false
            setHasMore(false)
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
        onEndReachedDuringMomentumRef.current = true
        setHasMore(true)
        getAnnouncements({ pageNo: 1, isRefresh: true })
    }

    const handleLoadMore = () => {
        if (onEndReachedDuringMomentumRef.current) {
            return
        }

        if (
            loading ||
            refreshing ||
            loadMoreLoading ||
            !hasMoreRef.current ||
            loadMoreLockRef.current
        ) {
            return
        }

        onEndReachedDuringMomentumRef.current = true
        loadMoreLockRef.current = true
        getAnnouncements({ pageNo: pageRef.current + 1, append: true })
    }

    const handleDetails = (id) => {
        navigation.navigate('AnnouncementDetails', { id })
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
                paddingTop: insets.top,
                paddingBottom: insets.bottom + 16,
            }}
        >
            <FlatList
                data={announcementList}
                keyExtractor={(item) => String(item.id)}
                renderItem={({ item }) => (
                    <TouchableOpacity
                        className="py-5 "
                        onPress={() => handleDetails(Number(item.id))}
                    >
                        <Text className="text-[--color-text] text-[16px] font-medium">
                            {item.actualTitle}
                        </Text>
                        {!!item.actualSmallTitle && (
                            <Text
                                className="text-[--color-text-weak] text-[13px] mt-3"
                                numberOfLines={2}
                            >
                                {item.actualSmallTitle}
                            </Text>
                        )}
                        <Text className="text-[--color-text-weak] text-[12px] mt-3">
                            {formatAnnouncementTime(item.ctime)}
                        </Text>
                    </TouchableOpacity>
                )}
                onRefresh={handleRefresh}
                refreshing={refreshing}
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.2}
                onMomentumScrollBegin={() => {
                    onEndReachedDuringMomentumRef.current = false
                }}
                showsVerticalScrollIndicator={false}
                ListFooterComponent={
                    loadMoreLoading ? (
                        <View className="items-center justify-center py-4">
                            <ActivityIndicator size="small" color={colors.colorTextWeak} />
                        </View>
                    ) : (
                        <View className="h-6" />
                    )
                }
            />
        </View>
    )
}

export default Announcement
