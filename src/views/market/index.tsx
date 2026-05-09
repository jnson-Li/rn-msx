import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useIsFocused, useNavigation } from '@react-navigation/native'
import { useDispatch, useSelector } from 'react-redux'
import { Keyboard, StyleSheet, Pressable, ScrollView, Text, View } from 'react-native'
import type { AppDispatch } from '@/store'
import MarketScreenSwipeTabs from '@/components/market/MarketScreenSwipeTabs'
import MarketList from '@/components/market/MarketList'
import FavoritesContent from '@/components/market/FavoritesContent'
import useMarketSceneState from '@/hooks/useMarketSceneState'
import useMarketPolling from '@/hooks/useMarketPolling'
import useFirstInstallFlag from '@/hooks/useFirstInstallFlag'
import useFavoriteMarketCacheRefresh from '@/hooks/useFavoriteMarketCacheRefresh'
import { getFavoriteRecommendList } from '@/api/favorite'
import { setRecommendList } from '@/store/slices/favorite-slice'
import { setSceneActiveMainTab } from '@/store/slices/market-slice'
import type { LocalizedMarketCategoryItem } from '@/types/market'
import { useTranslation } from 'react-i18next'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import CustomTabBar, { type CustomTabBarRoute } from '@/components/market/CustomTabBar'
import AlignAndroidText from '@/components/AlignAndroidText'
import SearchPanel from '@/components/search/SearchPanel'
import { getSearchHint } from '@/api/search'
import SearchIcon from '@/assets/icon/search/SearchIcon'

interface Props {
    route?: {
        params?: {
            initialTab?: 'favorites' | 'spot' | 'futures'
        }
    }
}

const styles = StyleSheet.create({
    screenContainer: {
        flex: 1,
        paddingTop: proportionalVerticalScale(8),
    },
    searchBar: {
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        height: 36,
        borderRadius: 18,
        paddingHorizontal: 12,
        marginHorizontal: proportionalScale(16),
        marginBottom: proportionalVerticalScale(16),
    },
    sceneContainer: {
        height: '100%',
    },
    secondaryTabsContainer: {
        flexGrow: 0,
        flexShrink: 0,
        marginTop: proportionalVerticalScale(12),
        marginBottom: proportionalVerticalScale(10),
    },
    secondaryTabsContent: {
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        gap: proportionalScale(20),
        paddingHorizontal: proportionalScale(16),
    },
    secondaryTab: {
        paddingVertical: proportionalVerticalScale(2),
    },
    tertiaryTabsContainer: {
        flexGrow: 0,
        flexShrink: 0,
        marginBottom: proportionalVerticalScale(14),
    },
    tertiaryTabsContent: {
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        gap: proportionalScale(8),
        paddingHorizontal: proportionalScale(16),
    },
    tertiaryTab: {
        borderRadius: proportionalScale(999),
        paddingHorizontal: proportionalScale(10),
        paddingVertical: proportionalVerticalScale(6),
    },
    secondaryLabel: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
    },
    tertiaryLabel: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalFontScale(18),
    },
    favoritesContentContainer: {
        paddingBottom: proportionalVerticalScale(140),
    },
    contentPagerContainer: {
        flex: 1,
    },
})

type MarketFilterTabVariant = 'secondary' | 'tertiary'

interface MarketFilterTabsProps {
    value: string
    options: LocalizedMarketCategoryItem[]
    variant: MarketFilterTabVariant
    onChange: (value: string) => void
    onInteractionChange?: (interacting: boolean) => void
}

function MarketFilterTabs({
    value,
    options,
    variant,
    onChange,
    onInteractionChange,
}: MarketFilterTabsProps) {
    const isSecondary = variant === 'secondary'

    return (
        <ScrollView
            horizontal
            bounces={!isSecondary}
            alwaysBounceHorizontal={!isSecondary}
            nestedScrollEnabled
            showsHorizontalScrollIndicator={false}
            style={isSecondary ? styles.secondaryTabsContainer : styles.tertiaryTabsContainer}
            contentContainerStyle={
                isSecondary ? styles.secondaryTabsContent : styles.tertiaryTabsContent
            }
            onScrollBeginDrag={() => onInteractionChange?.(true)}
            onScrollEndDrag={() => onInteractionChange?.(false)}
            onMomentumScrollEnd={() => onInteractionChange?.(false)}
        >
            {options.map((item) => {
                const active = item.key === value

                return (
                    <Pressable
                        key={item.key}
                        onPress={() => onChange(item.key)}
                        style={isSecondary ? styles.secondaryTab : styles.tertiaryTab}
                        className={
                            isSecondary
                                ? 'bg-transparent'
                                : active
                                  ? 'bg-[--color-border-line]'
                                  : 'bg-transparent'
                        }
                    >
                        <AlignAndroidText
                            fontWeight="medium"
                            style={isSecondary ? styles.secondaryLabel : styles.tertiaryLabel}
                            className={
                                active
                                    ? 'font-medium text-[--color-text]'
                                    : 'text-[--color-text-subtle-weak]'
                            }
                        >
                            {item.label}
                        </AlignAndroidText>
                    </Pressable>
                )
            })}
        </ScrollView>
    )
}

export default function MarketScreen({ route }: Props) {
    const dispatch = useDispatch<AppDispatch>()
    const navigation = useNavigation<any>()
    const hasConsumedInitialTabRef = useRef(false)
    const isInteractingWithCategoryTabsRef = useRef(false)
    const isPagerSwipingRef = useRef(false)
    const resumeFavoritePollingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const {
        activeTab,
        activeCategory,
        activeSort,
        visibleMainTabs,
        getTabState,
        setActiveTab,
        setActiveCategory,
        toggleSortField,
    } = useMarketSceneState('market')
    const { t, i18n } = useTranslation()
    const isFocused = useIsFocused()
    const favoritesVersion = useSelector((state: any) => state.favorite.favoritesVersion)
    const favoriteSilentRefreshVersion = useSelector(
        (state: any) => state.favorite.favoriteSilentRefreshVersion ?? 0,
    )
    const [searchVisible, setSearchVisible] = useState(false)
    const [favoriteDragPollingPaused, setFavoriteDragPollingPaused] = useState(false)
    const [favoritePollingResumeVersion, setFavoritePollingResumeVersion] = useState(0)
    const [hintText, setHintText] = useState('')
    const [thirdLevelTagsByCategory, setThirdLevelTagsByCategory] = useState<
        Record<string, string>
    >({
        rwa: '',
        rwa_futures: '',
        crypto: '',
        crypto_futures: '',
    })

    useEffect(() => {
        getSearchHint()
            .then((res: any) => {
                const item = res?.data
                if (item?.content) {
                    const prefix = item.is_hot === 1 ? '🔥 ' : ''
                    setHintText(`${prefix}${item.content}`)
                }
            })
            .catch(() => {})
    }, [i18n.language])

    const routes = useMemo<CustomTabBarRoute[]>(
        () =>
            [
                { key: 'favorites', title: t('swaptrade_market_item_favorites') },
                { key: 'spot', title: t('dela_spot') },
                { key: 'futures', title: t('trade_chart_function_filter_options_futures') },
            ].filter((item) => visibleMainTabs.includes(item.key)),
        [t, visibleMainTabs],
    )
    const rwaThirdLevelOptions = useMemo<LocalizedMarketCategoryItem[]>(
        () => [
            { key: 'ALL', label: t('commonall_column_tab_all') },
            { key: 'ETF', label: t('stonks_us_tag_etf') },
            { key: 'CCS', label: t('stonks_us_tag_ccs') },
            { key: 'Pharmaceuticals', label: t('stonks_us_tag_pharmaceuticals') },
            { key: 'Semiconductors', label: t('stonks_us_tag_semiconductors') },
            { key: 'Crypto', label: t('stonks_us_tag_crypto') },
            { key: 'Consumer', label: t('stonks_us_tag_consumer') },
            { key: 'Gaming', label: t('stonks_us_tag_gaming') },
            { key: 'AI', label: t('stonks_us_tag_ai') },
            { key: 'Technology', label: t('stonks_us_tag_technology') },
            { key: 'Commodities', label: t('stonks_us_tag_commodities') },
            { key: 'Energy', label: t('stonks_us_tag_energy') },
            { key: 'Aviation', label: t('stonks_us_tag_aviation') },
            { key: 'Finance', label: t('stonks_us_tag_finance') },
        ],
        [t],
    )
    const cryptoThirdLevelOptions = useMemo<LocalizedMarketCategoryItem[]>(
        () => [
            { key: 'ALL', label: t('commonall_column_tab_all') },
            { key: 'Solana', label: 'Solana' },
            { key: 'RWA', label: 'RWA' },
            { key: 'MEME', label: 'MEME' },
            { key: 'Layer1', label: 'Layer1' },
            { key: 'Layer2', label: 'Layer2' },
            { key: 'Defi', label: 'Defi' },
        ],
        [t],
    )
    const thirdLevelOptionsByCategory = useMemo<Record<string, LocalizedMarketCategoryItem[]>>(
        () => ({
            rwa: rwaThirdLevelOptions,
            rwa_futures: rwaThirdLevelOptions,
            crypto: cryptoThirdLevelOptions,
            crypto_futures: cryptoThirdLevelOptions,
        }),
        [cryptoThirdLevelOptions, rwaThirdLevelOptions],
    )

    useFirstInstallFlag()
    useFavoriteMarketCacheRefresh({ scenes: ['market'], watchAuthChange: false })

    useEffect(() => {
        const initialTab = route?.params?.initialTab
        if (!initialTab) {
            hasConsumedInitialTabRef.current = false
            return
        }

        if (hasConsumedInitialTabRef.current) {
            return
        }

        if (visibleMainTabs.includes(initialTab)) {
            dispatch(setSceneActiveMainTab({ scene: 'market', tab: initialTab }))
        }

        hasConsumedInitialTabRef.current = true
        navigation.setParams({ initialTab: undefined })
    }, [dispatch, navigation, route?.params?.initialTab, visibleMainTabs])

    useEffect(() => {
        const loadFavoriteData = async () => {
            try {
                const recommendRes = await getFavoriteRecommendList()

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
                console.error('Failed to load favorite data:', error)
            }
        }

        loadFavoriteData()
    }, [dispatch])

    const activeIndex = useMemo(() => {
        const idx = routes.findIndex((item) => item.key === activeTab)
        return idx < 0 ? 0 : idx
    }, [activeTab, routes])

    const getThirdLevelOptions = (category: string) => thirdLevelOptionsByCategory[category] ?? []

    const getResolvedTagsByCategory = (category: string) => thirdLevelTagsByCategory[category] ?? ''

    const setThirdLevelTag = (category: string, nextValue: string) => {
        setThirdLevelTagsByCategory((prev) => ({
            ...prev,
            [category]: nextValue === 'ALL' ? '' : nextValue,
        }))
    }

    const activeTags = getResolvedTagsByCategory(activeCategory)
    const activeTabState = useMemo(
        () => getTabState(activeTab, activeTags),
        [activeTab, activeTags, getTabState],
    )
    const activeThirdLevelOptions = getThirdLevelOptions(activeTabState.category)
    const defaultFavoriteCategoryKey =
        activeTab === 'favorites' ? (activeTabState.categoryConfig[0]?.key ?? 'all') : 'all'
    const shouldPausePollingForRecommendGrid =
        activeTab === 'favorites' &&
        activeTabState.category === defaultFavoriteCategoryKey &&
        activeTabState.hasRequested &&
        !activeTabState.cache.loading &&
        !activeTabState.cache.error &&
        activeTabState.cache.list.length === 0

    const handleFavoriteDragSortingChange = useCallback((sorting: boolean) => {
        if (resumeFavoritePollingTimerRef.current) {
            clearTimeout(resumeFavoritePollingTimerRef.current)
            resumeFavoritePollingTimerRef.current = null
        }

        if (sorting) {
            setFavoriteDragPollingPaused(true)
            return
        }

        resumeFavoritePollingTimerRef.current = setTimeout(() => {
            setFavoritePollingResumeVersion((prev) => prev + 1)
            setFavoriteDragPollingPaused(false)
            resumeFavoritePollingTimerRef.current = null
        }, 5000)
    }, [])

    useEffect(
        () => () => {
            if (resumeFavoritePollingTimerRef.current) {
                clearTimeout(resumeFavoritePollingTimerRef.current)
                resumeFavoritePollingTimerRef.current = null
            }
        },
        [],
    )

    useMarketPolling({
        scene: 'market',
        tab: activeTab,
        category: activeCategory,
        tags: activeTags,
        sort: activeSort,
        enabled: isFocused && !shouldPausePollingForRecommendGrid && !favoriteDragPollingPaused,
        refreshInterval: 5000,
        refreshKey: activeTab === 'favorites' ? favoritesVersion : undefined,
        silentRefreshKey: activeTab !== 'favorites' ? favoriteSilentRefreshVersion : undefined,
        initialFetchSilent:
            (activeTab === 'favorites' && favoritePollingResumeVersion > 0) ||
            (activeTab !== 'favorites' &&
                favoriteSilentRefreshVersion > 0 &&
                activeTabState.hasRequested),
    })

    const handleCategoryTabsInteractionChange = (interacting: boolean) => {
        isInteractingWithCategoryTabsRef.current = interacting
    }

    const jumpToActiveRoute = useCallback(
        (key: string) => {
            if (key === activeTab) return
            isInteractingWithCategoryTabsRef.current = false
            setActiveTab(key)
        },
        [activeTab, setActiveTab],
    )

    const shouldDisableMarketItemPress = useCallback(() => isPagerSwipingRef.current, [])

    const handlePagerSwipeStateChange = useCallback((swiping: boolean) => {
        isPagerSwipingRef.current = swiping
    }, [])

    const renderScene = ({ route }: { route: { key: string; title: string } }) => {
        const sceneTab = route.key
        const baseTabState = getTabState(sceneTab)
        const selectedTags = getResolvedTagsByCategory(baseTabState.category)
        const tabState = getTabState(sceneTab, selectedTags)

        if (sceneTab === 'favorites') {
            return (
                <FavoritesContent
                    scene="market"
                    list={tabState.cache.list}
                    loading={tabState.cache.loading}
                    error={tabState.cache.error}
                    hasRequested={tabState.hasRequested}
                    activeCategory={tabState.category}
                    activeCategoryConfig={tabState.categoryConfig}
                    sortState={tabState.sort}
                    onChangeCategory={(category) => setActiveCategory(sceneTab, category)}
                    onPressSortPrice={() => toggleSortField(sceneTab, 'lastPrice')}
                    onPressSortChange={() => toggleSortField(sceneTab, 'changePct')}
                    contentContainerStyle={styles.favoritesContentContainer}
                    onPressMore={() => setSearchVisible(true)}
                    onCategoryTabsInteractionChange={handleCategoryTabsInteractionChange}
                    onDragSortingChange={handleFavoriteDragSortingChange}
                    shouldDisableItemPress={shouldDisableMarketItemPress}
                />
            )
        }

        return (
            <View style={styles.sceneContainer}>
                <MarketList
                    limit={10}
                    items={tabState.cache.list}
                    loading={tabState.cache.loading}
                    error={tabState.cache.error}
                    hasRequested={tabState.hasRequested}
                    activeCategoryKey={tabState.category}
                    sortState={tabState.sort}
                    onPressSortPrice={() => toggleSortField(sceneTab, 'lastPrice')}
                    onPressSortChange={() => toggleSortField(sceneTab, 'changePct')}
                    onPressMore={() => setSearchVisible(true)}
                    shouldDisableItemPress={shouldDisableMarketItemPress}
                />
            </View>
        )
    }

    return (
        <View style={styles.screenContainer}>
            <Pressable
                onPress={() => setSearchVisible(true)}
                className="bg-[--color-background-primary50]"
                style={styles.searchBar}
            >
                <SearchIcon fill="#AFAFAF" />
                <AlignAndroidText
                    className="text-[14px] text-[--color-text-subtle-weak]"
                    style={{ marginLeft: 8, flex: 1 }}
                    numberOfLines={1}
                >
                    {hintText || t('toptabs_search')}
                </AlignAndroidText>
            </Pressable>

            {routes.length > 0 ? (
                <>
                    <CustomTabBar
                        navigationState={{ index: activeIndex, routes }}
                        jumpTo={jumpToActiveRoute}
                        position={undefined as never}
                        layout={{ width: 0, height: 0 }}
                        theme={{
                            showIndicator: false,
                            contentContainerStyle: {
                                paddingHorizontal: proportionalScale(16),
                            },
                        }}
                    />

                    {activeTab !== 'favorites' ? (
                        <>
                            <MarketFilterTabs
                                value={activeTabState.category}
                                options={activeTabState.categoryConfig}
                                variant="secondary"
                                onChange={(category) => setActiveCategory(activeTab, category)}
                                onInteractionChange={handleCategoryTabsInteractionChange}
                            />

                            {activeThirdLevelOptions.length > 0 ? (
                                <MarketFilterTabs
                                    key={`tertiary-${activeTab}-${activeTabState.category}`}
                                    value={activeTags || 'ALL'}
                                    options={activeThirdLevelOptions}
                                    variant="tertiary"
                                    onChange={(value) =>
                                        setThirdLevelTag(activeTabState.category, value)
                                    }
                                    onInteractionChange={handleCategoryTabsInteractionChange}
                                />
                            ) : null}
                        </>
                    ) : null}

                    <View style={styles.contentPagerContainer}>
                        <MarketScreenSwipeTabs
                            index={activeIndex}
                            routes={routes}
                            onIndexChange={(index) => {
                                const nextRoute = routes[index]
                                if (!nextRoute) return
                                isInteractingWithCategoryTabsRef.current = false
                                setActiveTab(nextRoute.key)
                            }}
                            renderScene={renderScene}
                            minHeight={proportionalVerticalScale(420)}
                            fillHeight
                            shouldBlockSwipe={() => isInteractingWithCategoryTabsRef.current}
                            onSwipeStateChange={handlePagerSwipeStateChange}
                        />
                    </View>
                </>
            ) : null}

            <SearchPanel
                visible={searchVisible}
                onClose={() => setSearchVisible(false)}
                hintText={hintText}
                onItemPress={(item: any, category: string) => {
                    if (category === 'crypto') return
                    Keyboard.dismiss()
                    if (category === 'rwa') {
                        navigation.navigate('Stonks100ChartDetailsV2', {
                            symbol: item.symbol.replace(/\.M$/i, ''),
                        })
                    } else if (category === 'contract') {
                        const isRwaContract = /\.M$/i.test(item.symbol)
                        navigation.navigate(
                            'ContractDetails',
                            isRwaContract
                                ? { ...item, symbol: item.symbol.replace(/\.M$/i, '') }
                                : { ...item, symbol: item.symbol + item.sub_symbol },
                        )
                    }
                    queueMicrotask(() => setSearchVisible(false))
                }}
                onInfoPress={(item: any, category: string) => {
                    Keyboard.dismiss()
                    if (category === 'notice') {
                        navigation.navigate('AnnouncementDetails', { id: Number(item.id) })
                    } else if (category === 'm_point') {
                        navigation.navigate('NewsDetails', { id: item.id })
                    }
                    queueMicrotask(() => setSearchVisible(false))
                }}
            />
        </View>
    )
}
