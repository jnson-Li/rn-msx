import { View, StyleSheet, Pressable, ScrollView } from 'react-native'
import { useState, useEffect, useCallback, useRef } from 'react'
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { useNavigation } from '@react-navigation/native'
import Icon from '@/components/Icon'
import AppText from '@/components/AppText'
import BottomCard from '@/components/BottomCard'
import ChooseIcon from '@/assets/icon/trade/ChooseIcon'
import IpoRecordItem from '@/views/ipo-record/components/IpoRecordItem'
import IpoRecordList from '@/views/ipo-record/components/IpoRecordList'
import {
    proportionalVerticalScale,
    proportionalFontScale,
    proportionalScale,
} from '@/utils/size-matters'
import { getIpoSubscribeRecordList, getIpoRedeemRecordList } from '@/api/ipo'

const scaleUp = (size) => proportionalScale(size)

const TABS = {
    SUBSCRIBE: 'subscribe',
    REDEEM: 'redeem',
}

const PAGE_SIZE = 20
const RECORD_STATUS = 0

const resolveIpoRecordListPayload = (res) => {
    const code = res?.code ?? res?.extra?.code
    if (code !== 0) {
        return { list: [], total: 0 }
    }

    const data = res?.data
    if (Array.isArray(data)) {
        return { list: data, total: data.length }
    }
    if (Array.isArray(data?.list)) {
        return {
            list: data.list,
            total: data.count ?? data.total ?? data.list.length,
        }
    }
    if (data && typeof data === 'object' && data.id != null) {
        return { list: [data], total: 1 }
    }

    return { list: [], total: 0 }
}

export default function IpoRecordPage() {
    const { t } = useTranslation()
    const navigation = useNavigation()

    const [activeTab, setActiveTab] = useState(TABS.SUBSCRIBE)
    const [showMarketTypeSheet, setShowMarketTypeSheet] = useState(false)
    const marketTypeSheetRef = useRef(null)
    const marketTypeArrowRotate = useSharedValue(0)
    const tabScrollRef = useRef(null)

    const [subData, setSubData] = useState([])
    const [subRefreshing, setSubRefreshing] = useState(true)
    const [subLoadingMore, setSubLoadingMore] = useState(false)
    const [subPage, setSubPage] = useState(1)
    const [subHasMore, setSubHasMore] = useState(true)

    const [redeemData, setRedeemData] = useState([])
    const [redeemRefreshing, setRedeemRefreshing] = useState(true)
    const [redeemLoadingMore, setRedeemLoadingMore] = useState(false)
    const [redeemPage, setRedeemPage] = useState(1)
    const [redeemHasMore, setRedeemHasMore] = useState(true)

    useEffect(() => {
        marketTypeArrowRotate.value = withTiming(showMarketTypeSheet ? 180 : 0, { duration: 180 })
    }, [showMarketTypeSheet, marketTypeArrowRotate])

    const marketTypeArrowAnimatedStyle = useAnimatedStyle(() => ({
        transform: [{ rotate: `${marketTypeArrowRotate.value}deg` }],
    }))

    const openMarketTypeSheet = useCallback(() => {
        setShowMarketTypeSheet(true)
        marketTypeSheetRef.current?.open()
    }, [])

    const handleMarketTypeSheetChanges = useCallback((visible) => {
        setShowMarketTypeSheet(visible)
    }, [])

    const handleSelectMarketType = useCallback(
        (type) => {
            marketTypeSheetRef.current?.close()
            if (type === 'ipo') return
            navigation.replace('TradeOrders', { marketType: type })
        },
        [navigation],
    )

    useEffect(() => {
        const frameId = requestAnimationFrame(() => {
            tabScrollRef.current?.scrollTo?.({ x: 0, animated: false })
        })
        return () => cancelAnimationFrame(frameId)
    }, [activeTab])

    const fetchSubscribe = useCallback(async (pageIndex, isRefresh = false) => {
        if (isRefresh) setSubRefreshing(true)
        else setSubLoadingMore(true)
        try {
            const res = await getIpoSubscribeRecordList({
                pageIndex,
                pageSize: PAGE_SIZE,
                status: RECORD_STATUS,
            })
            const { list: newList, total } = resolveIpoRecordListPayload(res)
            setSubHasMore(total > 0 ? pageIndex * PAGE_SIZE < total : newList.length === PAGE_SIZE)
            setSubData((prev) => (isRefresh ? newList : [...prev, ...newList]))
        } catch (err) {
            console.warn('[IpoRecordPage] fetchSubscribe failed:', err)
            if (isRefresh) setSubData([])
        } finally {
            if (isRefresh) setSubRefreshing(false)
            else setSubLoadingMore(false)
        }
    }, [])

    const fetchRedeem = useCallback(async (pageIndex, isRefresh = false) => {
        if (isRefresh) setRedeemRefreshing(true)
        else setRedeemLoadingMore(true)
        try {
            const res = await getIpoRedeemRecordList({
                pageIndex,
                pageSize: PAGE_SIZE,
                status: RECORD_STATUS,
            })
            const { list: newList, total } = resolveIpoRecordListPayload(res)
            setRedeemHasMore(
                total > 0 ? pageIndex * PAGE_SIZE < total : newList.length === PAGE_SIZE,
            )
            setRedeemData((prev) => (isRefresh ? newList : [...prev, ...newList]))
        } catch (err) {
            console.warn('[IpoRecordPage] fetchRedeem failed:', err)
            if (isRefresh) setRedeemData([])
        } finally {
            if (isRefresh) setRedeemRefreshing(false)
            else setRedeemLoadingMore(false)
        }
    }, [])

    useEffect(() => {
        fetchSubscribe(1, true)
        fetchRedeem(1, true)
    }, [fetchSubscribe, fetchRedeem])

    const isSubscribe = activeTab === TABS.SUBSCRIBE
    const currentData = isSubscribe ? subData : redeemData
    const currentRefreshing = isSubscribe ? subRefreshing : redeemRefreshing
    const currentLoadingMore = isSubscribe ? subLoadingMore : redeemLoadingMore
    const currentHasMore = isSubscribe ? subHasMore : redeemHasMore
    const currentPage = isSubscribe ? subPage : redeemPage
    const setCurrentPage = isSubscribe ? setSubPage : setRedeemPage
    const currentFetch = isSubscribe ? fetchSubscribe : fetchRedeem

    const onRefresh = useCallback(() => {
        setCurrentPage(1)
        currentFetch(1, true)
    }, [currentFetch, setCurrentPage])

    const onEndReached = useCallback(() => {
        if (currentRefreshing || currentLoadingMore || !currentHasMore) return
        const next = currentPage + 1
        setCurrentPage(next)
        currentFetch(next, false)
    }, [
        currentRefreshing,
        currentLoadingMore,
        currentHasMore,
        currentPage,
        currentFetch,
        setCurrentPage,
    ])

    const handleItemPress = useCallback(
        (item) => {
            if (!item?.id) return
            if (isSubscribe) {
                navigation.navigate('IpoSubscribeDetail', { id: item.id, record: item })
                return
            }
            navigation.navigate('IpoRedeemDetail', { id: item.id, record: item })
        },
        [isSubscribe, navigation],
    )

    const renderItem = useCallback(
        ({ item }) => (
            <IpoRecordItem
                item={item}
                recordType={isSubscribe ? 'subscribe' : 'redeem'}
                onPress={() => handleItemPress(item)}
            />
        ),
        [handleItemPress, isSubscribe],
    )

    const keyExtractor = useCallback(
        (item, index) => {
            const uniqueKey = item?.orderNo ?? item?.id ?? `row-${index}`
            return `${activeTab}-${uniqueKey}-${index}`
        },
        [activeTab],
    )

    const tabs = [
        { key: TABS.SUBSCRIBE, label: t('ipo_subscribe_record') },
        { key: TABS.REDEEM, label: t('ipo_redeem_record') },
    ]

    return (
        <SafeAreaView
            edges={['top', 'bottom']}
            className="flex-1 bg-[--bg-color]"
            style={styles.safeArea}
        >
            <View style={styles.topBar}>
                <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
                    <Icon size={20} className="text-[--color-text]" icon="&#xe6e1;" />
                </Pressable>
                <Pressable style={styles.topTitleWrap} onPress={openMarketTypeSheet}>
                    <AppText
                        className="text-[--color-text]"
                        style={styles.topTitle}
                        fontFamily="medium"
                    >
                        {t('ipo_record_title')}
                    </AppText>
                    <Animated.View style={marketTypeArrowAnimatedStyle}>
                        <Icon size={scaleUp(16)} className="text-[--color-text]" icon="&#xe62a;" />
                    </Animated.View>
                </Pressable>
                <View style={styles.topRightPlaceholder} />
            </View>

            <ScrollView
                ref={tabScrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.tabScroll}
                contentContainerStyle={styles.tabRow}
                className="border-b border-[--color-border-line]"
            >
                {tabs.map((tab) => (
                    <Pressable
                        key={tab.key}
                        onPress={() => setActiveTab(tab.key)}
                        style={styles.tabItem}
                    >
                        <AppText
                            className={
                                activeTab === tab.key
                                    ? 'text-[--color-text]'
                                    : 'text-[--color-text-subtle-weak]'
                            }
                            style={styles.tabText}
                            fontFamily="medium"
                            useFontForAllLanguages
                        >
                            {tab.label}
                        </AppText>
                        {activeTab === tab.key && (
                            <View style={styles.tabActiveDash} className="bg-[--color-icon]" />
                        )}
                    </Pressable>
                ))}
            </ScrollView>

            <View style={styles.listContainer}>
                <IpoRecordList
                    data={currentData}
                    loading={currentRefreshing}
                    loadingMore={currentLoadingMore}
                    onRefresh={onRefresh}
                    onEndReached={onEndReached}
                    emptyText={
                        isSubscribe
                            ? t('ipo_no_subscribe_record')
                            : t('ipo_no_redeem_record')
                    }
                    keyExtractor={keyExtractor}
                    renderItem={renderItem}
                />
            </View>

            <BottomCard ref={marketTypeSheetRef} handleChanges={handleMarketTypeSheetChanges}>
                <AppText
                    className="text-[--color-text]"
                    style={styles.sheetTitle}
                    fontFamily="medium"
                >
                    {t('commonall_filter_title_history')}
                </AppText>
                <Pressable
                    style={[styles.sheetOptionRow, styles.sheetOptionRowNoBorder]}
                    onPress={() => handleSelectMarketType('asset_bill')}
                >
                    <AppText
                        className="text-[--color-text]"
                        style={styles.sheetOptionText}
                        fontFamily="medium"
                    >
                        {t('account_asset_bill')}
                    </AppText>
                </Pressable>
                <Pressable
                    style={[styles.sheetOptionRow, styles.sheetOptionRowNoBorder]}
                    onPress={() => handleSelectMarketType('spot')}
                >
                    <AppText
                        className="text-[--color-text]"
                        style={styles.sheetOptionText}
                        fontFamily="medium"
                    >
                        {`${t('dela_spot')}${t('account_asset_records')}`}
                    </AppText>
                </Pressable>
                <Pressable
                    style={[styles.sheetOptionRow, styles.sheetOptionRowNoBorder]}
                    onPress={() => handleSelectMarketType('contract')}
                >
                    <AppText
                        className="text-[--color-text]"
                        style={styles.sheetOptionText}
                        fontFamily="medium"
                    >
                        {`${t('tab_bar_text_contract')}${t('account_asset_records')}`}
                    </AppText>
                </Pressable>
                <Pressable
                    style={[styles.sheetOptionRow, styles.sheetOptionRowNoBorder]}
                    onPress={() => handleSelectMarketType('ipo')}
                >
                    <AppText
                        className="text-[--color-text]"
                        style={styles.sheetOptionText}
                        fontFamily="medium"
                    >
                        {t('ipo_record_title')}
                    </AppText>
                    <ChooseIcon size={proportionalScale(16)} />
                </Pressable>
            </BottomCard>
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
    },
    topBar: {
        height: proportionalVerticalScale(52),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: proportionalScale(20),
    },
    backBtn: {
        position: 'absolute',
        left: proportionalScale(20),
        width: proportionalScale(22),
        height: proportionalScale(22),
        justifyContent: 'center',
        alignItems: 'center',
    },
    topTitleWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(4),
    },
    topTitle: {
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalFontScale(24),
        fontWeight: '500',
        includeFontPadding: false,
    },
    topRightPlaceholder: {
        position: 'absolute',
        right: proportionalScale(20),
        width: proportionalScale(22),
        height: proportionalScale(22),
    },
    tabRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(24),
        paddingHorizontal: proportionalScale(20),
    },
    tabScroll: {
        flexGrow: 0,
    },
    tabItem: {
        position: 'relative',
        height: proportionalVerticalScale(44),
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingBottom: proportionalVerticalScale(10),
    },
    tabText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
        fontWeight: '500',
    },
    tabActiveDash: {
        position: 'absolute',
        bottom: 0,
        width: proportionalScale(16),
        height: proportionalVerticalScale(2),
    },
    listContainer: {
        flex: 1,
    },
    sheetTitle: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
        fontWeight: '500',
        textAlign: 'center',
        marginBottom: proportionalVerticalScale(18),
    },
    sheetOptionRow: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: proportionalVerticalScale(14),
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.06)',
    },
    sheetOptionText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
        fontWeight: '500',
    },
    sheetOptionRowNoBorder: {
        borderBottomColor: 'transparent',
    },
})
