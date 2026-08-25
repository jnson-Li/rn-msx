import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native'
import { useNavigation, useRoute } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { getMessageListByPage, getNoticeList, markNoticeClick } from '@/api/message-center'
import { emitter } from '@/utils/bus'
import { openBannerLink } from '@/utils/bannerLink'
import { isMsxWebHost, resolveMsxWebLink, stripWebLocalePrefix } from '@/utils/msxWebLink'
import { navigateToStonks100Chart } from '@/utils/rwaSpotChartNav'
import { buildContractDetailsRouteParams } from '@/features/trade/shared/utils/contractDetailsRoute'
import { formatRelativeTime } from '@/utils/data'
import { isNetworkFailure } from '@/utils/request-outcome'
import { scale } from '@/utils/size-matters'
import { jsTheme } from '@/theme/jstheme'
import AppText from '@/components/AppText'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import LoadFailed from '@/components/LoadFailed'
import FilterIcon from '@/assets/icon/message-center/FilterIcon'
import MessageFilterPopup from './components/MessageFilterPopup'

const PAGE_SIZE = 20

// 自家 web 页：/xxx 相对路径，或 https://msx.com/... 绝对地址
const isMsxWebLink = (linkUrl) => {
    if (typeof linkUrl !== 'string' || !linkUrl.trim()) return false
    if (!/^[a-z][a-z\d+\-.]*:/i.test(linkUrl)) return true

    try {
        return isMsxWebHost(new URL(linkUrl).hostname)
    } catch {
        return false
    }
}

// 统一成 https://msx.com/{lang}/xxx
const toMsxWebUrl = (linkUrl, lang) => {
    let path = linkUrl

    if (/^https?:\/\//i.test(linkUrl)) {
        try {
            const url = new URL(linkUrl)
            path = `${url.pathname}${url.search}`
        } catch {
            path = ''
        }
    }

    // RN 的 URL 实现会补结尾斜杠，同时去掉链接自带的语言段避免拼成 /en/en/xxx
    const normalizedPath = stripWebLocalePrefix(path).replace(/\/+$/, '')
    const locale = String(lang).replace('_', '-')

    return `https://msx.com/${locale}${normalizedPath ? `/${normalizedPath}` : ''}`
}

const dedupeById = (list) => {
    const seen = new Set()

    return list.filter((item) => {
        const id = String(item?.id)
        if (seen.has(id)) return false
        seen.add(id)
        return true
    })
}

export default function ClassifyMessageList() {
    const navigation = useNavigation()
    const { params } = useRoute()
    const { classKey, title, unreadCount } = params ?? {}
    const { t, i18n } = useTranslation()
    const insets = useSafeAreaInsets()
    const { theme } = useSelector((state) => state.user)
    const colors = jsTheme[theme]

    const [msgList, setMsgList] = useState([])
    const [loading, setLoading] = useState(false)
    const [refreshing, setRefreshing] = useState(false)
    const [loadMoreLoading, setLoadMoreLoading] = useState(false)
    const [loadMoreError, setLoadMoreError] = useState(false)
    const [loadError, setLoadError] = useState(false)
    const [hasMore, setHasMore] = useState(true)
    const [headerUnreadCount, setHeaderUnreadCount] = useState(unreadCount)
    const [subTypeItems, setSubTypeItems] = useState([])
    const [selectedSubType, setSelectedSubType] = useState('')
    const [filterOpen, setFilterOpen] = useState(false)
    const pageRef = useRef(1)
    const hasMoreRef = useRef(true)
    const loadMoreLockRef = useRef(false)

    useLayoutEffect(() => {
        if (!title) return

        const badgeCount = Number(headerUnreadCount) || 0
        if (badgeCount <= 0) {
            navigation.setOptions({ title, headerTitle: undefined })
            return
        }

        navigation.setOptions({
            title,
            headerTitle: () => (
                <View className="flex-row items-center" style={styles.headerTitle}>
                    <AppText
                        className="text-[--color-text]"
                        fontFamily="medium"
                        style={styles.headerTitleText}
                        numberOfLines={1}
                    >
                        {title}
                    </AppText>
                    <View
                        className="bg-[--color-text-error] items-center justify-center"
                        style={styles.headerBadge}
                    >
                        <AppText
                            className="text-[--color-text-white]"
                            style={styles.headerBadgeText}
                        >
                            {badgeCount > 99 ? '99+' : badgeCount}
                        </AppText>
                    </View>
                </View>
            ),
        })
    }, [navigation, title, headerUnreadCount])

    useLayoutEffect(() => {
        navigation.setOptions({
            headerRight:
                classKey === 'system_msg'
                    ? () => (
                          <Pressable onPress={() => setFilterOpen(true)} hitSlop={8}>
                              <FilterIcon />
                          </Pressable>
                      )
                    : undefined,
        })
    }, [navigation, classKey])

    // 进入页面时拉取该分类的未读数与二级分类（筛选项）
    const getClassifyInfo = async () => {
        try {
            const res = await getNoticeList({ classKey })
            if (res?.extra?.code === 0) {
                const info = Array.isArray(res.data)
                    ? (res.data.find((item) => item.classKey === classKey) ?? res.data[0])
                    : res.data
                if (info?.unreadCount != null) setHeaderUnreadCount(info.unreadCount)
                setSubTypeItems(info?.subTypeItems ?? [])
            }
        } catch (error) {
            console.error('Error fetching classify info:', error)
        }
    }

    useEffect(() => {
        getClassifyInfo()
    }, [classKey])

    // 详情页标记已读成功后：本地把该条置为已读，并重新拉取未读数
    useEffect(() => {
        const handleMessageRead = ({ classKey: readClassKey, id }) => {
            if (readClassKey !== classKey) return

            setMsgList((prev) =>
                prev.map((item) =>
                    String(item?.id) === String(id) ? { ...item, status: 2 } : item,
                ),
            )
            getClassifyInfo()
        }

        emitter.on('MESSAGE_CENTER_MESSAGE_READ', handleMessageRead)
        return () => emitter.off('MESSAGE_CENTER_MESSAGE_READ', handleMessageRead)
    }, [classKey])

    const filterOptions = useMemo(
        () => [
            { key: '', label: t('msg_center_filter_all') },
            ...subTypeItems.map((item) => ({
                key: item.code,
                label: item.name?.[i18n.language] ?? item.name?.en ?? item.code,
            })),
        ],
        [subTypeItems, i18n.language, t],
    )

    const getMessages = async ({ pageNo = 1, append = false, isRefresh = false } = {}) => {
        if (pageNo === 1 && !isRefresh) {
            setLoading(true)
        }
        if (pageNo === 1) {
            setLoadError(false)
        }
        if (pageNo > 1) {
            setLoadMoreLoading(true)
            setLoadMoreError(false)
        }

        try {
            const res = await getMessageListByPage({
                lang: i18n.language,
                pageIndex: pageNo,
                pageSize: PAGE_SIZE,
                classKey,
                ...(selectedSubType ? { subType: selectedSubType } : {}),
            })
            if (res?.extra?.code === 0) {
                const nextList = res.data?.list ?? []
                const total = Number(res.data?.count ?? 0)
                const currentPage = Number(res.data?.pageIndex ?? pageNo)
                const currentPageSize = Number(res.data?.pageSize ?? PAGE_SIZE)
                const nextHasMore = total > currentPage * currentPageSize

                pageRef.current = currentPage
                hasMoreRef.current = nextHasMore
                setHasMore(nextHasMore)
                setLoadMoreError(false)
                setMsgList((prev) =>
                    append ? dedupeById([...prev, ...nextList]) : dedupeById(nextList),
                )
            } else if (!append) {
                // 服务端已经返回、只是业务码非 0：不是网络问题，按暂无数据展示而不是加载失败页
                console.warn('分类消息列表返回异常码:', res?.extra?.code, res?.extra?.msg)
                pageRef.current = 1
                hasMoreRef.current = false
                setHasMore(false)
                setLoadMoreError(false)
                setMsgList([])
            } else {
                setLoadMoreError(true)
            }
        } catch (error) {
            console.error('Error fetching classify messages:', error)
            if (!append) {
                setMsgList([])
                hasMoreRef.current = false
                setHasMore(false)
                setLoadMoreError(false)
                // 只有请求没打通（断网/超时/服务端 5xx）才翻到加载失败页，其余走暂无数据
                setLoadError(isNetworkFailure(error))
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
        pageRef.current = 1
        hasMoreRef.current = true
        loadMoreLockRef.current = false
        setHasMore(true)
        setLoadMoreError(false)
        // 切换筛选项时先清空，避免上一个筛选项的数据残留到新列表
        setMsgList([])
        getMessages({ pageNo: 1 })
    }, [i18n.language, classKey, selectedSubType])

    const handleRefresh = () => {
        setRefreshing(true)
        pageRef.current = 1
        hasMoreRef.current = true
        loadMoreLockRef.current = false
        setHasMore(true)
        setLoadMoreError(false)
        getMessages({ pageNo: 1, isRefresh: true })
    }

    // 加载失败页重试：回到首页重新拉取
    const handleRetry = () => {
        pageRef.current = 1
        hasMoreRef.current = true
        loadMoreLockRef.current = false
        setHasMore(true)
        setLoadMoreError(false)
        setLoadError(false)
        getMessages({ pageNo: 1 })
    }

    const handleLoadMore = () => {
        if (
            loading ||
            refreshing ||
            loadMoreLoading ||
            loadMoreLockRef.current ||
            !hasMoreRef.current ||
            msgList.length < PAGE_SIZE
        ) {
            return
        }

        loadMoreLockRef.current = true
        getMessages({ pageNo: pageRef.current + 1, append: true })
    }

    // 跳转优先级：ipoLinkUrl > url > 站内信详情页
    const handleMessagePress = async (item) => {
        const linkUrl = item?.ipoLinkUrl || item?.url

        const messageID = item?.messageID ?? item?.messageId ?? item?.id
        const noticeClassKey = item?.classKey || classKey
        if (messageID != null && noticeClassKey) {
            markNoticeClick({
                messageID: Number.isNaN(Number(messageID)) ? messageID : Number(messageID),
                classKey: noticeClassKey,
                clickURL: item?.clickURL || linkUrl || '',
            }).catch((error) => {
                // 埋点失败不应阻断消息详情或链接的正常打开。
                console.warn('上报公告点击埋点失败:', error)
            })
        }

        // 自家地址（行情页、站内信详情、帮助中心文章）都留在 App 内
        const internalRoute = resolveMsxWebLink(linkUrl)

        if (internalRoute?.type === 'spot') {
            navigateToStonks100Chart(navigation, { symbol: internalRoute.symbol })
            return
        }

        if (internalRoute?.type === 'contract') {
            navigation.navigate('ContractDetails', buildContractDetailsRouteParams(internalRoute))
            return
        }

        // 解析不出自家路由的才用 WebView 打开
        if (linkUrl && !internalRoute) {
            // /benefit-center、https://msx.com 这类自家 web 页：直接用 App 内 WebView 打开
            // https://msx.com/{lang}/xxx，不走免翻墙域名的 hash 转换
            if (isMsxWebLink(linkUrl)) {
                navigation.navigate('WebActivityPage', {
                    title: item?.actualTitle || title,
                    webUrl: toMsxWebUrl(linkUrl, i18n.language),
                })
                return
            }

            try {
                await openBannerLink({
                    linkUrl,
                    navigation,
                    title: item?.actualTitle || title,
                })
            } catch (error) {
                console.error('打开消息链接失败:', error)
            }
            return
        }

        const linkAlias = internalRoute?.type === 'noticeDetail' ? internalRoute.alias : null
        const linkUniqueId = internalRoute?.type === 'helpArticle' ? internalRoute.uniqueId : null

        if (item?.id == null && !item?.alias && !linkAlias && !linkUniqueId) {
            // 既没有链接也没有 id/alias，详情页取不到正文，只会展示暂无数据
            console.warn('消息缺少跳转目标:', item)
        }

        navigation.navigate('MessageDetail', {
            // 帮助中心文章按 uniqueId 取正文，不能再走 alias 的消息详情接口
            // link 里的 alias 指明了要打开哪一篇，优先级高于列表项自带的 alias
            alias: linkUniqueId ? undefined : linkAlias || item?.alias,
            uniqueId: linkUniqueId,
            title,
            id: item?.id,
            classKey,
            // 详情页优先用这个时间：帮助中心文章接口只有文章自己的 publishTime，
            // 不带过去两个页面显示的时间会对不上
            ctime: item?.ctime,
            // 带上列表当前的页码与筛选状态，方便详情页回带
            pageIndex: pageRef.current,
            subType: selectedSubType,
        })
    }

    const renderFooter = () => {
        if (loadMoreLoading) {
            return (
                <View className="items-center justify-center py-4">
                    <ActivityIndicator size="small" color={colors.colorTextWeak} />
                </View>
            )
        }

        if (loadMoreError && msgList.length > 0) {
            return (
                <Pressable className="items-center justify-center py-4" onPress={handleLoadMore}>
                    <AppText className="text-[12px] text-[--color-text-weak]">
                        {t('market_list_error_network_retry')}
                    </AppText>
                    <AppText className="text-[13px] mt-1 text-[--color-text]">
                        {t('camera_permission_retry')}
                    </AppText>
                </Pressable>
            )
        }

        if (!hasMore && msgList.length > 0) {
            return (
                <View className="items-center justify-center py-4">
                    <AppText className="text-[12px] text-[--color-text-weak]">
                        {t('no_more_data')}
                    </AppText>
                </View>
            )
        }

        return <View className="h-6" />
    }

    return (
        <View className="flex-1" style={{ paddingBottom: insets.bottom }}>
            {loadError ? (
                <LoadFailed onRetry={handleRetry} retrying={loading} />
            ) : (
                <FlatList
                    data={msgList}
                    keyExtractor={(item, index) => String(item?.id ?? index)}
                    renderItem={({ item }) => (
                        <View style={styles.msgItem}>
                            <Pressable
                                className="bg-[--color-bg-rh]"
                                style={styles.msgItemContent}
                                onPress={() => handleMessagePress(item)}
                            >
                                <AppText
                                    className="font-medium text-[--color-text]"
                                    fontFamily="medium"
                                    style={styles.actualTitle}
                                    numberOfLines={1}
                                >
                                    {item.actualTitle}
                                </AppText>
                                {!!item.actualSmallTitle && (
                                    <AppText
                                        className="text-[--color-text-primary]"
                                        style={styles.smallTitle}
                                        numberOfLines={2}
                                    >
                                        {item.actualSmallTitle}
                                    </AppText>
                                )}
                                <View className="flex-row items-center">
                                    <View
                                        className={`${
                                            item.status !== 2
                                                ? 'bg-[--color-text-error]'
                                                : 'bg-[--color-text-disabled]'
                                        } rounded-full`}
                                        style={styles.status}
                                    ></View>
                                    <AppText
                                        className="text-[--color-text-subtle]"
                                        style={styles.time}
                                    >
                                        {formatRelativeTime(item.ctime, t)}
                                    </AppText>
                                </View>
                            </Pressable>
                        </View>
                    )}
                    contentContainerStyle={{ flexGrow: 1 }}
                    onRefresh={handleRefresh}
                    refreshing={refreshing}
                    onEndReached={handleLoadMore}
                    onEndReachedThreshold={0.2}
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={
                        loading ? (
                            <View className="flex-1 items-center justify-center">
                                <ActivityIndicator size="small" color={colors.colorTextWeak} />
                            </View>
                        ) : (
                            <View className="flex-1 items-center justify-center">
                                <EmptyDataComponent
                                    showEmpty={true}
                                    customText={t('common_no_related_data')}
                                />
                            </View>
                        )
                    }
                    ListFooterComponent={renderFooter}
                />
            )}
            <MessageFilterPopup
                isOpen={filterOpen}
                options={filterOptions}
                selectedKey={selectedSubType}
                onClose={() => setFilterOpen(false)}
                onSelect={setSelectedSubType}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    headerTitle: {
        gap: scale(6),
    },
    headerTitleText: {
        fontSize: 20,
        flexShrink: 1,
    },
    headerBadge: {
        paddingHorizontal: scale(4),
        borderRadius: scale(8),
        minWidth: scale(16),
    },
    headerBadgeText: {
        fontSize: scale(12),
    },
    msgItem: {
        paddingHorizontal: scale(20),
        paddingVertical: scale(8),
    },
    msgItemContent: {
        padding: scale(20),
        borderRadius: scale(12),
    },
    actualTitle: {
        fontSize: scale(16),
        marginBottom: scale(8),
    },
    smallTitle: {
        fontSize: scale(14),
        marginBottom: scale(10.5),
    },
    time: {
        fontSize: scale(12),
    },
    status: {
        width: scale(8),
        height: scale(8),
        marginRight: scale(4),
    },
})
