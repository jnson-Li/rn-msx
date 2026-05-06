import {
    View,
    StyleSheet,
    Pressable,
    FlatList,
    ActivityIndicator,
    Modal,
    StatusBar,
    InteractionManager,
} from 'react-native'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
    SafeAreaView,
    SafeAreaProvider,
    initialWindowMetrics,
} from 'react-native-safe-area-context'
import dayjs from 'dayjs'
import { HStack, VStack } from '@/components/ui'
import { Skeleton } from '@/components/ui/skeleton'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import Icon from '@/components/Icon'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import { useNavigation, StackActions } from '@react-navigation/native'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import { queryStockNewsList, queryStockNewsDetail } from '@/api/us-trade.js'

const ps = (n) => proportionalScale(n)
const pv = (n) => proportionalVerticalScale(n)
const pf = (n) => proportionalFontScale(n)

const PAGE_SIZE = 10
const SKELETON_COLOR = 'bg-[--color-background-primary100]'

const isZhLang = (lang) => lang === 'zh' || lang === 'zh_TW'

// Chinese: 2025年09月30日 14:35
// Other languages: Sep 30, 2025, 4:35 PM
const formatNewsTimestamp = (timestamp, lang) => {
    if (!timestamp) return ''
    const d = dayjs(Number(timestamp))
    if (!d.isValid()) return ''
    if (isZhLang(lang)) {
        return d.format('YYYY年MM月DD日 HH:mm')
    }
    return d.format('MMM D, YYYY, h:mm A')
}

const cleanBodyText = (raw) =>
    String(raw || '')
        .replace(/\\r\\n/g, '\n')
        .replace(/\\n/g, '\n')
        .replace(/\\r/g, '\n')
        .replace(/\\t/g, '\t')
        .replace(/^[\s\u3000]+|[\s\u3000]+$/g, '')

const SkBlock = ({ width, height = pv(16) }) => (
    <Skeleton variant="rounded" startColor={SKELETON_COLOR} style={{ width, height }} />
)

const NewsTab = memo(({ currentUS }) => {
    const { t, i18n } = useTranslation()
    const navigation = useNavigation()

    const symbol = currentUS?.symbol

    const [list, setList] = useState([])
    const [page, setPage] = useState(1)
    const [total, setTotal] = useState(0)
    const [loading, setLoading] = useState(false)
    const [loadingMore, setLoadingMore] = useState(false)
    const [refreshing, setRefreshing] = useState(false)

    const [selectedItemId, setSelectedItemId] = useState(null)
    const [detail, setDetail] = useState(null)
    const [detailLoading, setDetailLoading] = useState(false)

    const fetchSeqRef = useRef(0)

    const fetchList = useCallback(
        async (targetPage = 1, append = false) => {
            if (!symbol) return
            const seq = ++fetchSeqRef.current
            if (append) {
                setLoadingMore(true)
            } else if (targetPage === 1 && list.length === 0) {
                setLoading(true)
            } else {
                setRefreshing(true)
            }

            try {
                const res = await queryStockNewsList({
                    symbol,
                    page: targetPage,
                    page_size: PAGE_SIZE,
                })
                if (seq !== fetchSeqRef.current) return
                const ok = res?.code === 0 || res?.extra?.code === 0
                const data = res?.data || {}
                const items = Array.isArray(data.list) ? data.list : []

                if (ok) {
                    setTotal(Number(data.total) || 0)
                    setPage(Number(data.page) || targetPage)
                    setList((prev) => (append ? [...prev, ...items] : items))
                } else if (!append) {
                    setList([])
                    setTotal(0)
                }
            } catch (error) {
                if (seq !== fetchSeqRef.current) return
                console.error('Error fetching stock news list:', error)
                if (!append) {
                    setList([])
                    setTotal(0)
                }
            } finally {
                if (seq === fetchSeqRef.current) {
                    setLoading(false)
                    setLoadingMore(false)
                    setRefreshing(false)
                }
            }
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [symbol],
    )

    useEffect(() => {
        setList([])
        setPage(1)
        setTotal(0)
        if (symbol) {
            fetchList(1, false)
        }
    }, [symbol, fetchList])

    const hasMore = list.length < total

    const handleLoadMore = useCallback(() => {
        if (loading || loadingMore || refreshing) return
        if (!hasMore) return
        fetchList(page + 1, true)
    }, [loading, loadingMore, refreshing, hasMore, page, fetchList])

    const openDetail = useCallback(
        async (itemId) => {
            if (!itemId || !symbol) return
            setSelectedItemId(itemId)
            setDetail(null)
            setDetailLoading(true)
            try {
                const res = await queryStockNewsDetail({ symbol, item_id: itemId })
                const ok = res?.code === 0 || res?.extra?.code === 0
                if (ok) {
                    setDetail(res?.data || null)
                } else {
                    setDetail(null)
                }
            } catch (error) {
                console.error('Error fetching stock news detail:', error)
                setDetail(null)
            } finally {
                setDetailLoading(false)
            }
        },
        [symbol],
    )

    const closeDetail = useCallback(() => {
        setSelectedItemId(null)
        setDetail(null)
        setDetailLoading(false)
    }, [])

    const goTrade = useCallback(() => {
        if (!currentUS?.symbol) return
        const navState = navigation.getState?.()
        const routes = navState?.routes || []
        for (let i = routes.length - 2; i >= 0; i--) {
            const r = routes[i]
            if (
                r?.name === 'Stonks100DetailsV2' &&
                (r?.params?.symbol === currentUS.symbol ||
                    r?.params?.detailInfo?.symbol === currentUS.symbol)
            ) {
                navigation.dispatch(StackActions.pop(routes.length - 1 - i))
                return
            }
        }
        navigation.navigate('Stonks100DetailsV2', currentUS)
    }, [navigation, currentUS])

    // 详情 Modal 内的"交易"：先关掉 Modal，再跳转，避免新页面被 Modal 遮挡
    const handleTradeFromDetail = useCallback(() => {
        closeDetail()
        InteractionManager.runAfterInteractions(() => {
            goTrade()
        })
    }, [closeDetail, goTrade])

    const renderListSkeletonItem = (key) => (
        <VStack key={`sk-${key}`} style={styles.skeletonItem}>
            <SkBlock width="70%" height={pv(20)} />
            <View style={{ height: pv(8) }} />
            <SkBlock width="100%" height={pv(16)} />
            <View style={{ height: pv(6) }} />
            <SkBlock width="80%" height={pv(16)} />
            <View style={{ height: pv(8) }} />
            <SkBlock width={ps(120)} height={pv(14)} />
        </VStack>
    )

    const renderListItem = ({ item }) => {
        const time = formatNewsTimestamp(item.timestamp, i18n.language)
        return (
            <Pressable
                onPress={() => openDetail(item.item_id)}
                style={({ pressed }) => [styles.itemPressable, pressed && { opacity: 0.7 }]}
            >
                <VStack style={styles.itemContent}>
                    <AppText
                        className="text-[--color-text]"
                        style={styles.itemTitle}
                        fontFamily="medium"
                        useFontForAllLanguages
                        numberOfLines={2}
                    >
                        {item.title}
                    </AppText>
                    {!!item.summary && (
                        <AppText
                            className="text-[--color-text]"
                            style={styles.itemSummary}
                            fontFamily="regular"
                            useFontForAllLanguages
                            numberOfLines={2}
                        >
                            {item.summary}
                        </AppText>
                    )}
                    {!!time && (
                        <AppText
                            className="text-[--color-text-subtle]"
                            style={styles.itemTime}
                            fontFamily="regular"
                            useFontForAllLanguages
                        >
                            {time}
                        </AppText>
                    )}
                </VStack>
            </Pressable>
        )
    }

    const renderItemSeparator = () => <View style={styles.itemSeparator} />

    const listEmptyState = useMemo(() => {
        if (loading) return null
        return (
            <VStack style={styles.emptyState}>
                <NoDataIcon size={ps(96)} fill={''} />
                <AppText
                    className="text-[--color-text-subtle]"
                    style={styles.emptyText}
                    fontFamily="regular"
                >
                    {t('colisting_list_text_nodata')}
                </AppText>
            </VStack>
        )
    }, [loading, t])

    const renderListBody = () => {
        if (loading && list.length === 0) {
            return (
                <View style={styles.skeletonWrap}>
                    {[0, 1, 2, 3].map((i) => renderListSkeletonItem(i))}
                </View>
            )
        }
        return (
            <FlatList
                data={list}
                keyExtractor={(item) => String(item.item_id)}
                renderItem={renderListItem}
                ItemSeparatorComponent={renderItemSeparator}
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.4}
                contentContainerStyle={[styles.listContent, list.length === 0 && styles.listEmpty]}
                ListEmptyComponent={listEmptyState}
                ListFooterComponent={
                    loadingMore ? (
                        <View style={styles.footerLoading}>
                            <ActivityIndicator size="small" color="#ffffff" />
                        </View>
                    ) : null
                }
                showsVerticalScrollIndicator={false}
            />
        )
    }

    const renderDetailModal = () => {
        const visible = !!selectedItemId
        const time = detail?.timestamp ? formatNewsTimestamp(detail.timestamp, i18n.language) : ''
        const title = detail?.title || ''
        const body = cleanBodyText(detail?.body)
        const headerTitle = `${ symbol || ''}${
            isZhLang(i18n.language) ? ' - 新闻' : ' - News'
        }`.trim()

        return (
            <Modal
                visible={visible}
                animationType="slide"
                onRequestClose={closeDetail}
                presentationStyle="fullScreen"
                statusBarTranslucent
            >
                {/* Modal 在 iOS 是独立 UIWindow，必须重新提供 SafeAreaProvider 才能让 SafeAreaView 拿到正确 insets */}
                <SafeAreaProvider initialMetrics={initialWindowMetrics}>
                    <View style={styles.detailRoot}>
                        <StatusBar barStyle="light-content" />
                        <SafeAreaView edges={['top', 'bottom']} style={styles.detailSafeArea}>
                            <HStack style={styles.detailHeader}>
                                <Pressable
                                    onPress={closeDetail}
                                    hitSlop={12}
                                    style={styles.detailHeaderIcon}
                                >
                                    <Icon
                                        size={20}
                                        className="text-[--color-text]"
                                        icon="&#xe6e1;"
                                    />
                                </Pressable>
                                <View style={styles.detailHeaderTitleWrap}>
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.detailHeaderTitle}
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                        numberOfLines={1}
                                    >
                                        {headerTitle}
                                    </AppText>
                                </View>
                                <View style={styles.detailHeaderIcon} />
                            </HStack>

                            {detailLoading || !detail ? (
                                <VStack style={styles.detailSkeleton}>
                                    <SkBlock width="80%" height={pv(28)} />
                                    <View style={{ height: pv(16) }} />
                                    <SkBlock width={ps(120)} height={pv(16)} />
                                    <View style={{ height: pv(20) }} />
                                    <SkBlock width="100%" height={pv(16)} />
                                    <View style={{ height: pv(8) }} />
                                    <SkBlock width="100%" height={pv(16)} />
                                    <View style={{ height: pv(8) }} />
                                    <SkBlock width="80%" height={pv(16)} />
                                </VStack>
                            ) : (
                                <FlatList
                                    data={[0]}
                                    keyExtractor={() => 'detail'}
                                    renderItem={() => (
                                        <VStack style={styles.detailContent}>
                                            {!!title && (
                                                <AppText
                                                    className="text-[--color-text]"
                                                    style={styles.detailTitle}
                                                    fontFamily="semibold"
                                                    useFontForAllLanguages
                                                >
                                                    {title}
                                                </AppText>
                                            )}
                                            {!!time && (
                                                <AppText
                                                    className="text-[--color-text-subtle]"
                                                    style={styles.detailTime}
                                                    fontFamily="regular"
                                                    useFontForAllLanguages
                                                >
                                                    {time}
                                                </AppText>
                                            )}
                                            {!!body && (
                                                <AppText
                                                    className="text-[--color-text]"
                                                    style={styles.detailBody}
                                                    fontFamily="regular"
                                                    useFontForAllLanguages
                                                >
                                                    {body}
                                                </AppText>
                                            )}
                                        </VStack>
                                    )}
                                    showsVerticalScrollIndicator={false}
                                />
                            )}

                            <AppButton
                                style={styles.tradeButton}
                                textStyle={styles.tradeButtonText}
                                textClassName=""
                                onPress={handleTradeFromDetail}
                                type="darkdeal"
                            >
                                {t('commonall_enterfield_btn_trade')}
                            </AppButton>
                        </SafeAreaView>
                    </View>
                </SafeAreaProvider>
            </Modal>
        )
    }

    return (
        <View style={styles.wrapper}>
            {renderListBody()}

            <AppButton
                style={styles.tradeButton}
                textStyle={styles.tradeButtonText}
                textClassName=""
                onPress={goTrade}
                type="darkdeal"
            >
                {t('commonall_enterfield_btn_trade')}
            </AppButton>

            {renderDetailModal()}
        </View>
    )
})

const styles = StyleSheet.create({
    wrapper: {
        flex: 1,
    },
    listContent: {
        paddingHorizontal: ps(16),
        paddingBottom: pv(16),
    },
    listEmpty: {
        flexGrow: 1,
        justifyContent: 'center',
    },
    skeletonWrap: {
        paddingHorizontal: ps(16),
        paddingTop: pv(8),
    },
    skeletonItem: {
        paddingVertical: pv(20),
    },
    itemPressable: {
        paddingVertical: pv(20),
    },
    itemContent: {
        gap: pv(8),
    },
    itemTitle: {
        fontSize: pf(15),
        lineHeight: pf(22),
    },
    itemSummary: {
        fontSize: pf(13),
        lineHeight: pf(20),
    },
    itemTime: {
        fontSize: pf(12),
        lineHeight: pf(16),
        marginTop: pv(2),
    },
    itemSeparator: {
        height: StyleSheet.hairlineWidth,
        marginVertical: pv(20),
        backgroundColor: 'rgba(255, 255, 255, 0.04)',
    },
    footerLoading: {
        paddingVertical: pv(16),
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: pv(40),
        gap: pv(12),
    },
    emptyText: {
        fontSize: pf(13),
        lineHeight: pf(18),
    },
    tradeButton: {
        height: pv(44),
        marginHorizontal: ps(16),
        marginVertical: pv(16),
        borderRadius: pv(22),
    },
    tradeButtonText: {
        fontSize: pf(16),
        fontWeight: '500',
    },
    detailRoot: {
        flex: 1,
        backgroundColor: '#000000',
    },
    detailSafeArea: {
        flex: 1,
    },
    detailHeader: {
        height: pv(48),
        paddingHorizontal: ps(12),
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    detailHeaderIcon: {
        width: ps(36),
        height: ps(36),
        alignItems: 'center',
        justifyContent: 'center',
    },
    detailHeaderTitleWrap: {
        flex: 1,
        alignItems: 'center',
    },
    detailHeaderTitle: {
        fontSize: pf(16),
        lineHeight: pf(22),
    },
    detailContent: {
        paddingHorizontal: ps(16),
        paddingTop: pv(16),
        paddingBottom: pv(24),
        gap: pv(12),
    },
    detailTitle: {
        fontSize: pf(20),
        lineHeight: pf(28),
    },
    detailTime: {
        fontSize: pf(12),
        lineHeight: pf(16),
        marginTop: pv(4),
    },
    detailBody: {
        fontSize: pf(15),
        lineHeight: pf(24),
        marginTop: pv(8),
    },
    detailSkeleton: {
        paddingHorizontal: ps(16),
        paddingTop: pv(16),
    },
})

export default NewsTab
