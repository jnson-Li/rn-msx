import {
    View,
    StyleSheet,
    Pressable,
    FlatList,
    ScrollView,
    ActivityIndicator,
    Modal,
    StatusBar,
    Platform,
} from 'react-native'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
    SafeAreaView,
    SafeAreaProvider,
    initialWindowMetrics,
    useSafeAreaInsets,
} from 'react-native-safe-area-context'
import dayjs from 'dayjs'
import { HStack, VStack } from '@/components/ui'
import { Skeleton } from '@/components/ui/skeleton'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import Icon from '@/components/Icon'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import { useNavigation } from '@react-navigation/native'
import navigation from '@/navigation/navigation'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import {
    queryContractStockNewsDetail,
    queryContractStockNewsList,
    queryStockNewsDetail,
    queryStockNewsList,
} from '@/api/us-trade.js'

import { useSelector } from 'react-redux'
import { getDetailPageColors } from '@/theme/detailTheme'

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

const NewsTab = memo(({ currentUS, tradeTargetMode = 'spot' }) => {
    const { t, i18n } = useTranslation()
    // const navigation = useNavigation()
    const insets = useSafeAreaInsets()
    const theme = useSelector((state) => state.user.theme)
    const colors = useMemo(() => getDetailPageColors(theme), [theme])

    const symbol = currentUS?.symbol
    const isRwaContractMode = tradeTargetMode === 'rwaContract'

    const [list, setList] = useState([])
    const [page, setPage] = useState(1)
    const [total, setTotal] = useState(0)
    /** 有标的时首帧即视为加载中，避免进「新闻」Tab 先闪无数据空态 */
    const [loading, setLoading] = useState(() => Boolean(symbol))
    const [loadingMore, setLoadingMore] = useState(false)
    const [refreshing, setRefreshing] = useState(false)

    const [selectedItemId, setSelectedItemId] = useState(null)
    const [detail, setDetail] = useState(null)
    const [detailLoading, setDetailLoading] = useState(false)

    const fetchSeqRef = useRef(0)
    const newsListQuery = isRwaContractMode ? queryContractStockNewsList : queryStockNewsList
    const newsDetailQuery = isRwaContractMode ? queryContractStockNewsDetail : queryStockNewsDetail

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
                const res = await newsListQuery({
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
        [newsListQuery, symbol],
    )

    /** 详情滚到底留白：略大于 Home 条即可，收窄后仍保留少量呼吸边 */
    const detailFooterSpacerHeight = useMemo(
        () => Math.max(pv(20), insets.bottom + pv(6)),
        [insets.bottom],
    )
    const bottomActionMarginBottom = useMemo(() => Math.max(insets.bottom, pv(12)), [insets.bottom])

    useEffect(() => {
        setList([])
        setPage(1)
        setTotal(0)
        if (symbol) {
            setLoading(true)
            fetchList(1, false)
        } else {
            setLoading(false)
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
                const res = await newsDetailQuery({ symbol, item_id: itemId })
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
        [newsDetailQuery, symbol],
    )

    const closeDetail = useCallback(() => {
        setSelectedItemId(null)
        setDetail(null)
        setDetailLoading(false)
    }, [])

    const goTrade = useCallback(() => {
        if (!currentUS?.symbol) return
        navigation.navigateToBottomTab('ContractPage', {
            mode: tradeTargetMode,
            symbol: currentUS.symbol,
        })
    }, [currentUS, tradeTargetMode])

    const handleTradeFromDetail = useCallback(() => {
        closeDetail()
        goTrade()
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
                            className="text-[--color-text-weak]"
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

    const renderItemSeparator = () => (
        <View className="bg-[--color-border-line04]" style={styles.itemSeparator} />
    )

    const listEmptyState = useMemo(() => {
        if (loading) return null
        return (
            <VStack style={styles.emptyState}>
                <NoDataIcon size={ps(96)} fill={colors.subtleWeakText} />
                <AppText
                    className="text-[--color-text-subtle]"
                    style={styles.emptyText}
                    fontFamily="regular"
                >
                    {t('common_no_related_data')}
                </AppText>
            </VStack>
        )
    }, [loading, t])

    const renderListBody = () => {
        if (loading && list.length === 0) {
            return (
                <View style={[styles.skeletonWrap, styles.listFlex]}>
                    {[0, 1, 2, 3].map((i) => renderListSkeletonItem(i))}
                </View>
            )
        }
        return (
            <FlatList
                style={styles.listFlex}
                data={list}
                keyExtractor={(item) => String(item.item_id)}
                renderItem={renderListItem}
                ItemSeparatorComponent={renderItemSeparator}
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.4}
                contentContainerStyle={[
                    styles.listContent,
                    styles.listContentGrow,
                    list.length === 0 && styles.listEmpty,
                ]}
                ListEmptyComponent={listEmptyState}
                ListFooterComponent={
                    loadingMore ? (
                        <View style={styles.footerLoading}>
                            <ActivityIndicator size="small" color={colors.text} />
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
        const bodyParagraphs = body
            .split(/\n\s*\n+/)
            .map((paragraph) => paragraph.trim())
            .filter(Boolean)
        const namePrefix = isZhLang(i18n.language)
            ? String(detail?.name || symbol || '').trim()
            : String(symbol || '').trim()
        const headerSuffix = isZhLang(i18n.language) ? ' - 新闻' : ' - News'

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
                    <View className="bg-[--bg-color]" style={styles.detailRoot}>
                        <StatusBar
                            barStyle={theme === 'light' ? 'dark-content' : 'light-content'}
                        />
                        <SafeAreaView edges={['top', 'bottom']} style={styles.detailSafeArea}>
                            <View style={styles.detailColumn}>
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
                                        <View style={styles.detailHeaderTitleOuter}>
                                            {detailLoading ? (
                                                <View style={styles.detailHeaderTitleRow}>
                                                    <View
                                                        style={{
                                                            flex: 1,
                                                            minWidth: 0,
                                                            marginRight: ps(6),
                                                        }}
                                                    >
                                                        <SkBlock width="100%" height={pv(20)} />
                                                    </View>
                                                    <SkBlock
                                                        width={
                                                            isZhLang(i18n.language)
                                                                ? ps(52)
                                                                : ps(56)
                                                        }
                                                        height={pv(20)}
                                                    />
                                                </View>
                                            ) : (
                                                <View style={styles.detailHeaderTitleRow}>
                                                    <AppText
                                                        className="text-[--color-text]"
                                                        style={[
                                                            styles.detailHeaderTitle,
                                                            styles.detailHeaderTitleName,
                                                        ]}
                                                        fontFamily="medium"
                                                        useFontForAllLanguages
                                                        numberOfLines={1}
                                                        ellipsizeMode="tail"
                                                    >
                                                        {namePrefix}
                                                    </AppText>
                                                    <AppText
                                                        className="text-[--color-text]"
                                                        style={[
                                                            styles.detailHeaderTitle,
                                                            styles.detailHeaderTitleSuffix,
                                                        ]}
                                                        fontFamily="medium"
                                                        useFontForAllLanguages
                                                        numberOfLines={1}
                                                    >
                                                        {headerSuffix}
                                                    </AppText>
                                                </View>
                                            )}
                                        </View>
                                    </View>
                                    <View style={styles.detailHeaderIcon} />
                                </HStack>

                                <View style={styles.detailScrollSlot}>
                                    {detailLoading || !detail ? (
                                        <ScrollView
                                            style={styles.detailScrollFill}
                                            contentContainerStyle={styles.detailFlatListContent}
                                            showsVerticalScrollIndicator={false}
                                            keyboardShouldPersistTaps="handled"
                                            contentInsetAdjustmentBehavior="never"
                                        >
                                            <VStack style={styles.detailSkeleton}>
                                                <SkBlock width="80%" height={pv(28)} />
                                                <View style={{ height: pv(16) }} />
                                                <SkBlock width={ps(120)} height={pv(16)} />
                                                <View style={{ height: pv(20) }} />
                                                <SkBlock width="100%" height={pv(16)} />
                                                <View style={{ height: pv(8) }} />
                                                <SkBlock width="100%" height={pv(16)} />
                                                <View style={{ height: pv(8) }} />
                                                <SkBlock width="88%" height={pv(16)} />
                                                <View style={{ height: pv(8) }} />
                                                <SkBlock width="100%" height={pv(16)} />
                                                <View style={{ height: pv(8) }} />
                                                <SkBlock width="72%" height={pv(16)} />
                                                <View style={{ height: pv(8) }} />
                                                <SkBlock width="100%" height={pv(16)} />
                                                <View style={{ height: pv(8) }} />
                                                <SkBlock width="94%" height={pv(16)} />
                                                <View style={{ height: pv(8) }} />
                                                <SkBlock width="100%" height={pv(16)} />
                                                <View style={{ height: pv(8) }} />
                                                <SkBlock width="86%" height={pv(16)} />
                                                <View style={{ height: pv(12) }} />
                                                <SkBlock width="100%" height={pv(16)} />
                                                <View style={{ height: pv(8) }} />
                                                <SkBlock width="100%" height={pv(16)} />
                                                <View style={{ height: pv(8) }} />
                                                <SkBlock width="68%" height={pv(16)} />
                                                <View style={{ height: pv(8) }} />
                                                <SkBlock width="100%" height={pv(16)} />
                                                <View style={{ height: pv(8) }} />
                                                <SkBlock width="90%" height={pv(16)} />
                                                <View style={{ height: pv(8) }} />
                                                <SkBlock width="100%" height={pv(16)} />
                                                <View style={{ height: pv(8) }} />
                                                <SkBlock width="82%" height={pv(16)} />
                                            </VStack>
                                        </ScrollView>
                                    ) : (
                                        <ScrollView
                                            style={styles.detailScrollFill}
                                            contentContainerStyle={styles.detailFlatListContent}
                                            showsVerticalScrollIndicator={false}
                                            keyboardShouldPersistTaps="handled"
                                            contentInsetAdjustmentBehavior="never"
                                        >
                                            <View style={styles.detailContent}>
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
                                                    <View style={styles.detailBodyWrap}>
                                                        {bodyParagraphs.map((paragraph, index) => (
                                                            <AppText
                                                                key={`detail-body-${index}`}
                                                                className="text-[--color-text]"
                                                                style={[
                                                                    styles.detailBody,
                                                                    index !==
                                                                        bodyParagraphs.length - 1 &&
                                                                        styles.detailBodyParagraph,
                                                                ]}
                                                                fontFamily="regular"
                                                                useFontForAllLanguages
                                                            >
                                                                {paragraph}
                                                            </AppText>
                                                        ))}
                                                        {Platform.OS === 'ios' ? (
                                                            <View
                                                                style={styles.detailBodyScrollPad}
                                                            />
                                                        ) : null}
                                                    </View>
                                                )}
                                            </View>
                                            <View
                                                style={[
                                                    styles.detailScrollFooterSpacer,
                                                    { height: detailFooterSpacerHeight },
                                                ]}
                                            />
                                        </ScrollView>
                                    )}
                                </View>

                                <AppButton
                                    style={[
                                        styles.bottomAction,
                                        { marginBottom: bottomActionMarginBottom },
                                    ]}
                                    textStyle={styles.tradeButtonText}
                                    textClassName=""
                                    onPress={handleTradeFromDetail}
                                    type="contrast"
                                >
                                    {t('commonall_enterfield_btn_trade')}
                                </AppButton>
                            </View>
                        </SafeAreaView>
                    </View>
                </SafeAreaProvider>
            </Modal>
        )
    }

    return (
        <View style={styles.wrapper}>
            <View style={styles.listOuterFlex}>{renderListBody()}</View>

            <AppButton
                style={[styles.bottomAction, { marginBottom: bottomActionMarginBottom }]}
                textStyle={styles.tradeButtonText}
                textClassName=""
                onPress={goTrade}
                type="contrast"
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
    /** 列表/骨架占满标题与底部「交易」之间的空间，避免条数少时按钮随内容高度上下跳 */
    listOuterFlex: {
        flex: 1,
        minHeight: 0,
    },
    listFlex: {
        flex: 1,
    },
    listContent: {
        paddingHorizontal: ps(16),
        paddingBottom: pv(16),
    },
    listContentGrow: {
        flexGrow: 1,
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
        fontSize: pf(16),
        lineHeight: pf(22),
    },
    itemSummary: {
        fontSize: pf(14),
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
        // 颜色改走 --color-border-line04（深色值与原来的 rgba(255,255,255,0.04) 完全一致）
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
    bottomAction: {
        height: pv(44),
        marginHorizontal: ps(16),
        marginTop: pv(16),
        borderRadius: pv(22),
    },
    tradeButtonText: {
        fontSize: pf(16),
        fontWeight: '500',
    },
    detailRoot: {
        flex: 1,
        // 背景改走 --bg-color（深色 #000000，浅色 #ffffff）
    },
    detailSafeArea: {
        flex: 1,
    },
    detailColumn: {
        flex: 1,
    },
    /** 详情正文/骨架区域：撑满头部与底部按钮之间，骨架→正文切换时按钮位置不变 */
    detailScrollSlot: {
        flex: 1,
        minHeight: 0,
    },
    detailScrollFill: {
        flex: 1,
    },
    /** 正文可滚区域 content：横屏窄机撑满宽度；短稿时 flexGrow 仍铺满中间区域 */
    detailFlatListContent: {
        flexGrow: 1,
        alignItems: 'stretch',
        paddingBottom: pv(4),
    },
    /** 列表尾部占位（实际高度由 detailFooterSpacerHeight 覆盖，含底部安全区） */
    detailScrollFooterSpacer: {
        width: '100%',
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
        minWidth: 0,
        alignItems: 'center',
        justifyContent: 'center',
    },
    detailHeaderTitleOuter: {
        maxWidth: '100%',
        minWidth: 0,
        alignSelf: 'center',
    },
    /** 短标题整体居中；过长时仅省略 namePrefix，后缀始终完整 */
    detailHeaderTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        maxWidth: '100%',
        minWidth: 0,
    },
    detailHeaderTitle: {
        fontSize: pf(16),
        lineHeight: pf(22),
    },
    detailHeaderTitleName: {
        flexShrink: 1,
        minWidth: 0,
    },
    detailHeaderTitleSuffix: {
        flexShrink: 0,
    },
    detailContent: {
        width: '100%',
        maxWidth: '100%',
        alignSelf: 'stretch',
        paddingHorizontal: ps(16),
        paddingTop: pv(16),
        paddingBottom: pv(6),
        gap: pv(12),
    },
    detailTitle: {
        fontSize: pf(20),
        lineHeight: pf(28),
    },
    detailTime: {
        fontSize: pf(12),
        lineHeight: pf(18),
        marginTop: pv(4),
    },
    detailBodyWrap: {
        width: '100%',
    },
    /** 不参与字体量高，只把 ScrollView 可滚高度顶上去（见正文处注释） */
    detailBodyScrollPad: {
        width: '100%',
        height: pv(10),
    },
    detailBody: {
        fontSize: pf(14),
        lineHeight: pf(22),
    },
    detailBodyParagraph: {
        marginBottom: pv(16),
    },
    detailSkeleton: {
        paddingHorizontal: ps(16),
        paddingTop: pv(16),
    },
    /** 骨架底部：占满中间剩余高度，大块 shimmer 铺满正文区 */
    detailSkeletonTail: {
        flex: 1,
        minHeight: 0,
        width: '100%',
        marginTop: pv(10),
    },
    detailSkeletonBulk: {
        flex: 1,
        width: '100%',
        marginTop: pv(10),
        borderRadius: pv(8),
        minHeight: pv(140),
    },
})

export default NewsTab
