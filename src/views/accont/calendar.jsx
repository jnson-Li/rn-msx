import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native'
import SkeletonLoading from 'expo-skeleton-loading'
import { useSelector } from 'react-redux'
import { useIsFocused } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { getCorporateActions } from '@/api/us-trade'
import AppText from '@/components/AppText'
import DividendEventCard from '@/components/DividendEventCard'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import { proportStyles } from '@/styles/proportStyles'
import { truncateDecimalTrimZero } from '@/utils/utils'

const DIVIDEND_PAGE_SIZE = 10
const DIVIDEND_SKELETON_ROWS = 5
const ACTION_TYPE_DIVIDEND = 1
const ACTION_TYPE_SPLIT = 2
const FILTER_UNREGISTERED = 'all'
const FILTER_REGISTERED = 'holding'

const keyExtractor = (item) => item.key

const createInitialDividendState = () => ({
    events: [],
    pageIndex: 1,
    hasMore: true,
    loading: false,
    loadingMore: false,
    inited: false,
})

const filterToType = (filter) => (filter === FILTER_REGISTERED ? 2 : 1)

const fallbackTranslations = {
    stonks_dividend_unregistered: '未登记',
    stonks_dividend_registered: '已登记',
}

const translateWithFallback = (t, key) => {
    const translated = t(key)
    return translated === key ? fallbackTranslations[key] || key : translated
}

const normalizeRecord = (item, isSimplifiedChinese) => {
    const stockCode = item.stock_code || ''
    const stockName = item.stock_name || ''
    const displayCode = stockCode ? `${stockCode}.M` : ''
    const showZhName = isSimplifiedChinese && stockName

    return {
        raw: item,
        ticker: stockCode,
        symbol: stockCode,
        name: showZhName ? stockName : displayCode || stockName || '--',
        subName: showZhName ? displayCode : '',
        logo: item.stock_icon || '',
        actionType: item.action_type,
        dividendPerShare:
            item.action_type === ACTION_TYPE_DIVIDEND ? item.dividend_per_share : undefined,
        splitFrom: item.action_type === ACTION_TYPE_SPLIT ? item.split_from : undefined,
        splitTo: item.action_type === ACTION_TYPE_SPLIT ? item.split_to : undefined,
        recordDate:
            item.ex_dividend_date ||
            item.effective_date ||
            (item.action_type === ACTION_TYPE_SPLIT && item.execution_date) ||
            '',
        executionDate: item.pay_date || item.execution_date || '',
        sharesHeld: item.shares_held,
        totalAmount: item.total_amount,
    }
}

const formatDividendPerShare = (record) => {
    if (record.actionType !== ACTION_TYPE_DIVIDEND) return '--'
    const value = record.dividendPerShare
    if (value === null || value === undefined || value === '') return '--'
    return `${value}`
}

const formatSplitRatio = (record) => {
    if (record.actionType !== ACTION_TYPE_SPLIT) return '--'
    const { splitFrom, splitTo } = record
    if (
        splitFrom === null ||
        splitFrom === undefined ||
        splitFrom === '' ||
        splitTo === null ||
        splitTo === undefined ||
        splitTo === ''
    ) {
        return '--'
    }
    return `${splitFrom}:${splitTo}`
}

const formatSharesHeld = (value) => {
    if (value === null || value === undefined || value === '') return '--'
    const numericValue = Number(value)
    if (Number.isNaN(numericValue)) return '--'
    return truncateDecimalTrimZero(numericValue, 6)
}

const formatTotalAmount = (value) => {
    const numericValue = Number(value)
    if (value === null || value === undefined || value === '' || Number.isNaN(numericValue)) {
        return { text: '--', colorClassName: 'text-[--color-text]' }
    }
    const colorClassName =
        numericValue > 0
            ? 'text-[--color-text-up]'
            : numericValue < 0
              ? 'text-[--color-text-down]'
              : 'text-[--color-text]'
    const text =
        numericValue < 0
            ? `-$${truncateDecimalTrimZero(Math.abs(numericValue), 2)}`
            : `$${truncateDecimalTrimZero(numericValue, 2)}`
    return { text, colorClassName }
}

const dividendCardIconSize = () => {
    const w = proportStyles.w1.width
    return (typeof w === 'number' ? w : 0) * 38
}

function DividendRowSkeleton() {
    const theme = useSelector((state) => state.user.theme)
    const background = theme === 'light' ? '#d9d9d9' : '#555555'
    const highlight = theme === 'light' ? '#ffffff' : '#666666'
    const iconS = dividendCardIconSize()
    const bar12 = Math.max(12, Math.round(Number(proportStyles.fs12.fontSize) || 12))
    const bar14 = Math.max(14, Math.round(Number(proportStyles.fs14.fontSize) || 14))
    const barRadius = Math.max(4, Math.round(bar12 * 0.25))

    return (
        <SkeletonLoading background={background} highlight={highlight}>
            <View
                className="border-b border-[--color-border-header]"
                style={[proportStyles.pb16, proportStyles.mb16]}
            >
                <View className="flex-row items-center" style={proportStyles.gap8}>
                    <View
                        className="items-center justify-center overflow-hidden bg-[--color-background-primary100]"
                        style={{
                            width: iconS,
                            height: iconS,
                            borderRadius: iconS / 2,
                        }}
                    />
                    <View
                        className="flex-1 min-w-0 rounded bg-[--color-background-primary100]"
                        style={{ height: bar14, width: '62%', borderRadius: barRadius }}
                    />
                </View>
                <View
                    className="rounded bg-[--color-background-primary100]"
                    style={[
                        proportStyles.mt12,
                        { height: bar12, width: '78%', borderRadius: barRadius },
                    ]}
                />
                <View
                    className="rounded bg-[--color-background-primary100]"
                    style={[
                        proportStyles.mt4,
                        { height: bar14, width: '52%', borderRadius: barRadius },
                    ]}
                />
                <View className="flex-row items-center justify-between" style={proportStyles.mt16}>
                    <View
                        className="rounded bg-[--color-background-primary100]"
                        style={{ height: bar12, width: '40%', borderRadius: barRadius }}
                    />
                    <View
                        className="rounded bg-[--color-background-primary100]"
                        style={{ height: bar12, width: '36%', borderRadius: barRadius }}
                    />
                </View>
                <View className="flex-row items-center justify-between" style={proportStyles.mt4}>
                    <View
                        className="rounded bg-[--color-background-primary100]"
                        style={{ height: bar14, width: '32%', borderRadius: barRadius }}
                    />
                    <View
                        className="rounded bg-[--color-background-primary100]"
                        style={{ height: bar14, width: '36%', borderRadius: barRadius }}
                    />
                </View>
                <View className="flex-row items-center justify-between" style={proportStyles.mt16}>
                    <View
                        className="rounded bg-[--color-background-primary100]"
                        style={{ height: bar12, width: '38%', borderRadius: barRadius }}
                    />
                    <View
                        className="rounded bg-[--color-background-primary100]"
                        style={{ height: bar12, width: '38%', borderRadius: barRadius }}
                    />
                </View>
                <View className="flex-row items-center justify-between" style={proportStyles.mt4}>
                    <View
                        className="rounded bg-[--color-background-primary100]"
                        style={{ height: bar14, width: '34%', borderRadius: barRadius }}
                    />
                    <View
                        className="rounded bg-[--color-background-primary100]"
                        style={{ height: bar14, width: '34%', borderRadius: barRadius }}
                    />
                </View>
            </View>
        </SkeletonLoading>
    )
}

export default function Calendar({ navigation }) {
    const isFocused = useIsFocused()
    const { t, i18n } = useTranslation()
    const listRef = useRef(null)
    const requestIdRef = useRef(0)
    const currentScrollYRef = useRef(0)
    const isRestoringScrollRef = useRef(false)
    const pendingScrollOffsetRef = useRef(0)
    const scrollOffsetByFilterRef = useRef({
        [FILTER_UNREGISTERED]: 0,
        [FILTER_REGISTERED]: 0,
    })
    const loadMoreLockRef = useRef({
        [FILTER_UNREGISTERED]: false,
        [FILTER_REGISTERED]: false,
    })
    const hasMoreRef = useRef({
        [FILTER_UNREGISTERED]: true,
        [FILTER_REGISTERED]: true,
    })
    const [filter, setFilter] = useState(FILTER_UNREGISTERED)
    const [dividendStateByFilter, setDividendStateByFilter] = useState(() => ({
        [FILTER_UNREGISTERED]: createInitialDividendState(),
        [FILTER_REGISTERED]: createInitialDividendState(),
    }))

    const isRegisteredTab = filter === FILTER_REGISTERED
    const currentDividendState = dividendStateByFilter[filter] || createInitialDividendState()
    const dividendEvents = currentDividendState.events
    const dividendPageIndex = currentDividendState.pageIndex
    const dividendHasMore = currentDividendState.hasMore
    const dividendLoading = currentDividendState.loading
    const dividendLoadingMore = currentDividendState.loadingMore
    const dividendInited = currentDividendState.inited

    const fetchDividendEvents = useCallback(
        async ({ pageIndex = 1, append = false, requestedFilter = filter } = {}) => {
            const reqId = ++requestIdRef.current
            const type = filterToType(requestedFilter)

            setDividendStateByFilter((prev) => ({
                ...prev,
                [requestedFilter]: {
                    ...(prev[requestedFilter] || createInitialDividendState()),
                    hasMore: append
                        ? (prev[requestedFilter] || createInitialDividendState()).hasMore
                        : true,
                    loading: append
                        ? (prev[requestedFilter] || createInitialDividendState()).loading
                        : true,
                    loadingMore: append,
                },
            }))

            try {
                const res = await getCorporateActions({
                    pageIndex,
                    pageSize: DIVIDEND_PAGE_SIZE,
                    type,
                })
                if (reqId !== requestIdRef.current) return

                const successCode = res?.code ?? res?.extra?.code
                if (successCode === 0) {
                    const payload = res?.data || {}
                    const rawList = payload?.list || {}
                    const sourceList =
                        type === 1
                            ? rawList?.unregistered_list || []
                            : rawList?.registered_list || []
                    const total = Number(payload?.count || rawList?.total || 0)
                    const normalizedList = sourceList.map((item) =>
                        normalizeRecord(item, i18n.language === 'zh'),
                    )

                    setDividendStateByFilter((prev) => {
                        const previousState = prev[requestedFilter] || createInitialDividendState()
                        const nextHasMore = pageIndex * DIVIDEND_PAGE_SIZE < total
                        hasMoreRef.current[requestedFilter] = nextHasMore
                        return {
                            ...prev,
                            [requestedFilter]: {
                                ...previousState,
                                events: append
                                    ? [...previousState.events, ...normalizedList]
                                    : normalizedList,
                                pageIndex,
                                hasMore: nextHasMore,
                                inited: true,
                            },
                        }
                    })
                } else if (!append) {
                    setDividendStateByFilter((prev) => {
                        const previousState = prev[requestedFilter] || createInitialDividendState()
                        hasMoreRef.current[requestedFilter] = false
                        return {
                            ...prev,
                            [requestedFilter]: {
                                ...previousState,
                                events: previousState.inited ? previousState.events : [],
                                hasMore: false,
                                inited: true,
                            },
                        }
                    })
                }
            } catch (err) {
                console.log('获取分红日历失败', err)
                if (reqId !== requestIdRef.current) return
                if (!append) {
                    setDividendStateByFilter((prev) => {
                        const previousState = prev[requestedFilter] || createInitialDividendState()
                        hasMoreRef.current[requestedFilter] = false
                        return {
                            ...prev,
                            [requestedFilter]: {
                                ...previousState,
                                events: previousState.inited ? previousState.events : [],
                                hasMore: false,
                                inited: true,
                            },
                        }
                    })
                }
            } finally {
                if (reqId !== requestIdRef.current) return
                loadMoreLockRef.current[requestedFilter] = false
                setDividendStateByFilter((prev) => {
                    const previousState = prev[requestedFilter] || createInitialDividendState()
                    return {
                        ...prev,
                        [requestedFilter]: {
                            ...previousState,
                            loading: false,
                            loadingMore: false,
                        },
                    }
                })
            }
        },
        [filter, i18n.language],
    )

    useEffect(() => {
        if (!isFocused) return
        if (currentDividendState.inited) return
        fetchDividendEvents({ pageIndex: 1, append: false, requestedFilter: filter })
    }, [currentDividendState.inited, fetchDividendEvents, filter, isFocused])

    const handleFilterChange = useCallback(
        (nextFilter) => {
            if (nextFilter === filter) return
            scrollOffsetByFilterRef.current[filter] = currentScrollYRef.current
            const nextOffset = scrollOffsetByFilterRef.current[nextFilter] || 0
            pendingScrollOffsetRef.current = nextOffset
            currentScrollYRef.current = nextOffset
            isRestoringScrollRef.current = true
            setFilter(nextFilter)
            setDividendStateByFilter((prev) => {
                const previousState = prev[nextFilter] || createInitialDividendState()
                return {
                    ...prev,
                    [nextFilter]: {
                        ...previousState,
                        pageIndex: 1,
                    },
                }
            })
        },
        [filter],
    )

    useEffect(() => {
        const offset = scrollOffsetByFilterRef.current[filter] || 0
        pendingScrollOffsetRef.current = offset
        isRestoringScrollRef.current = true
        requestAnimationFrame(() => {
            listRef.current?.scrollToOffset({
                offset,
                animated: false,
            })
            requestAnimationFrame(() => {
                isRestoringScrollRef.current = false
            })
        })
    }, [filter])

    const handleScroll = useCallback(
        (event) => {
            if (isRestoringScrollRef.current) return
            const offsetY = event.nativeEvent.contentOffset.y
            currentScrollYRef.current = offsetY
            scrollOffsetByFilterRef.current[filter] = offsetY
        },
        [filter],
    )

    const handleContentSizeChange = useCallback(() => {
        if (!isRestoringScrollRef.current) return
        listRef.current?.scrollToOffset({
            offset: pendingScrollOffsetRef.current || 0,
            animated: false,
        })
    }, [])

    const handleLoadMore = useCallback(() => {
        if (
            dividendLoading ||
            dividendLoadingMore ||
            loadMoreLockRef.current[filter] ||
            !hasMoreRef.current[filter] ||
            dividendEvents.length < DIVIDEND_PAGE_SIZE
        ) {
            return
        }

        loadMoreLockRef.current[filter] = true
        fetchDividendEvents({
            pageIndex: dividendPageIndex + 1,
            append: true,
            requestedFilter: filter,
        })
    }, [
        dividendHasMore,
        dividendEvents.length,
        dividendLoading,
        dividendLoadingMore,
        dividendPageIndex,
        filter,
        fetchDividendEvents,
    ])

    const handleItemPress = useCallback(
        (stock) => {
            navigation.navigate('Stonks100ChartDetailsV2', {
                symbol: stock?.ticker,
            })
        },
        [navigation],
    )

    const data = useMemo(() => {
        if (!dividendInited) {
            return Array.from({ length: DIVIDEND_SKELETON_ROWS }, (_, index) => ({
                type: 'skeleton',
                key: `sk-div-${index}`,
            }))
        }
        if (!dividendLoading && dividendEvents.length === 0) {
            return [{ type: 'empty', key: 'empty' }]
        }
        return dividendEvents.map((item, index) => ({
            type: 'dividendItem',
            key: `dividend-${filter}-${item?.ticker || item?.symbol || 'unknown'}-${index}`,
            data: {
                ...item,
                dividendPerShareText: formatDividendPerShare(item),
                splitRatioText: formatSplitRatio(item),
                sharesHeldText: formatSharesHeld(item.sharesHeld),
                totalAmountText: formatTotalAmount(item.totalAmount).text,
                totalAmountColorClassName: formatTotalAmount(item.totalAmount).colorClassName,
            },
        }))
    }, [dividendEvents, dividendInited, dividendLoading, filter])

    const renderItem = useCallback(
        ({ item }) => {
            if (item.type === 'skeleton') {
                return <DividendRowSkeleton />
            }
            if (item.type === 'empty') {
                return (
                    <View className="items-center justify-center" style={proportStyles.pt32}>
                        <EmptyDataComponent
                            showEmpty={true}
                            customText={t('common_no_related_data')}
                        />
                    </View>
                )
            }
            return (
                <DividendEventCard
                    item={item.data}
                    variant="list"
                    showRegisteredFields={isRegisteredTab}
                    onPress={handleItemPress}
                />
            )
        },
        [handleItemPress, isRegisteredTab, t],
    )

    return (
        <View className="flex-1 bg-[--bg-color]">
            <View
                className="flex-row items-center bg-[--bg-color]"
                style={[
                    proportStyles.ph20,
                    proportStyles.pt8,
                    proportStyles.pb16,
                    proportStyles.gap8,
                ]}
            >
                <Pressable
                    onPress={() => handleFilterChange(FILTER_UNREGISTERED)}
                    className={`items-center justify-center rounded-full ${
                        filter === FILTER_UNREGISTERED ? 'bg-[--color-background-primary100]' : ''
                    }`}
                    style={[proportStyles.ph12, proportStyles.pv6]}
                >
                    <AppText
                        fontFamily="medium"
                        className={
                            filter === FILTER_UNREGISTERED
                                ? 'text-[--color-text]'
                                : 'text-[--color-text-subtle]'
                        }
                        style={proportStyles.fs12}
                    >
                        {translateWithFallback(t, 'stonks_dividend_unregistered')}
                    </AppText>
                </Pressable>
                <Pressable
                    onPress={() => handleFilterChange(FILTER_REGISTERED)}
                    className={`items-center justify-center rounded-full ${
                        filter === FILTER_REGISTERED ? 'bg-[--color-background-primary100]' : ''
                    }`}
                    style={[proportStyles.ph12, proportStyles.pv6]}
                >
                    <AppText
                        fontFamily="medium"
                        className={
                            filter === FILTER_REGISTERED
                                ? 'text-[--color-text]'
                                : 'text-[--color-text-subtle]'
                        }
                        style={proportStyles.fs12}
                    >
                        {translateWithFallback(t, 'stonks_dividend_registered')}
                    </AppText>
                </Pressable>
            </View>
            <FlatList
                key={filter}
                ref={listRef}
                data={data}
                keyExtractor={keyExtractor}
                renderItem={renderItem}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={proportStyles.ph20}
                onScroll={handleScroll}
                onContentSizeChange={handleContentSizeChange}
                scrollEventThrottle={16}
                onEndReachedThreshold={0.2}
                onEndReached={handleLoadMore}
                ListFooterComponent={
                    dividendLoadingMore ? (
                        <View style={proportStyles.pv12}>
                            <ActivityIndicator />
                        </View>
                    ) : null
                }
            />
        </View>
    )
}
