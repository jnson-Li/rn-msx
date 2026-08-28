import React, { forwardRef, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BottomSheetBackdrop, BottomSheetModal } from '@gorhom/bottom-sheet'
import { ActivityIndicator, Keyboard, Platform, View } from 'react-native'
import { useSelector } from 'react-redux'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import { shouldHideRwaMarketCategoriesForRegion } from '@/constants/market'
import { favoriteAdd, favoriteDelete } from '@/api/us-trade'
import { getSearchHint } from '@/api/search'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import { useToast } from '@/hooks/useToast.jsx'
import navigation from '@/navigation/navigation'
import { proportStyles } from '@/styles/proportStyles'
import { scale } from '@/utils/size-matters'
import { buildContractDetailsRouteParams } from '@/features/trade/shared/utils/contractDetailsRoute'
import { CRYPTO_DIGITAL_NAV_TYPE, resolveCryptoDigitalItemNav } from '@/utils/cryptoDigitalItemNav'
import { CONTRACT_DIALOG_DARK_THEME } from '../contract-dialog/contractDialogDarkTheme'
import {
    getContractPickerTags,
    resolveContractPickerSelectionMeta,
} from './contractPickerV2.config'
import { formatMarketCryptoSpotBaseSymbol } from '@/utils/marketCryptoSpotSymbol'
import useContractPickerV2Controller from './hooks/useContractPickerV2Controller'
import useContractPickerV2Data from './hooks/useContractPickerV2Data'
import ContractPickerSearchBar from './components/ContractPickerSearchBar'
import ContractPickerTopTabs from './components/ContractPickerTopTabs'
import ContractPickerFilterTabs from './components/ContractPickerFilterTabs'
import ContractPickerList from './components/ContractPickerList'
import FavoriteRecommendGrid from '@/components/market/FavoriteRecommendGrid'
import useContractPickerFavoriteRecommend from './hooks/useContractPickerFavoriteRecommend'
import {
    useMiniTickerQuoteMap,
    getContractPickerItemKey,
} from '@/features/market/realtime/useMiniTickerQuoteMap'
import { useMarketWsQuoteEnabled } from '@/features/market/realtime/useMarketWsQuoteEnabled'

const FIXED_DARK_THEME_NAME = 'dark'

function resolveFavoriteType(item, category) {
    const type = Number(item?.product ?? item?.favoriteType ?? item?.type)
    if (Number.isFinite(type) && type > 0) return type
    if (category === 'crypto') return 5
    if (category === 'rwa') return 1
    return 0
}

function buildFavoriteMutationKey(item, category) {
    const type = resolveFavoriteType(item, category)
    const rawSymbol = String(item?.symbol ?? '')
    const symbol =
        type === 5
            ? formatMarketCryptoSpotBaseSymbol(rawSymbol).replace(/\.M$/i, '')
            : rawSymbol.replace(/\.M$/i, '')

    return `${symbol}:${type}`
}

/** 合约/市场品种选择弹窗：编�?controller + data + 子组�?*/
const ContractDialogV2 = forwardRef(
    (
        {
            onSelect, // 选中品种回调 (symbol, meta)
            initialPrimaryTab = 'favorites',
            initialCategory,
            forceDark = false,
            onContractPickerOpenChange,
            preferSelectionCallback = true,
        } = {},
        ref, // BottomSheetModal ref，父组件 present/close
    ) => {
        const reduxTheme = useSelector((state) => state.user.theme)
        const regionCountryCode = useSelector((state) => state.appFlags.regionCountryCode)
        const hideRwaForRegion = shouldHideRwaMarketCategoriesForRegion(regionCountryCode)
        const theme = forceDark ? FIXED_DARK_THEME_NAME : reduxTheme
        const themeColors = jsTheme[theme]
        const { t, i18n } = useTranslation()
        const language = i18n.resolvedLanguage ?? i18n.language
        const insets = useSafeAreaInsets()
        const toast = useToast()
        const { requireLogin } = useRequireLogin()
        const [sheetIndex, setSheetIndex] = useState(-1)
        const isVisible = sheetIndex >= 0 // 控制 data hook 是否请求/轮询
        const [searchHintText, setSearchHintText] = useState('')
        const [favoriteOptimisticMap, setFavoriteOptimisticMap] = useState({})
        const [favoritePendingMap, setFavoritePendingMap] = useState({})
        const favoritePendingRef = useRef(new Set())

        useEffect(() => {
            if (!isVisible) return undefined

            getSearchHint()
                .then((res) => {
                    const item = res?.data
                    if (item?.content) {
                        const prefix = item.is_hot === 1 ? '🔥 ' : ''
                        setSearchHintText(`${prefix}${item.content}`)
                        return
                    }

                    setSearchHintText('')
                })
                .catch(() => {})

            return undefined
        }, [i18n.language, isVisible])

        const controller = useContractPickerV2Controller({
            initialPrimaryTab,
            initialCategory,
            hideRwaForRegion,
        })

        const dataState = useContractPickerV2Data({
            primaryTab: controller.primaryTab,
            category: controller.activeCategory,
            tag: controller.activeTag,
            sortState: controller.sortState,
            keyword: controller.keyword,
            enabled: isVisible,
        })

        const closePicker = useCallback(() => {
            ref.current?.close()
        }, [ref])

        const favoriteRecommend = useContractPickerFavoriteRecommend({
            primaryTab: controller.primaryTab,
            activeCategory: controller.activeCategory,
            keyword: controller.keyword,
            loading: dataState.loading,
            error: dataState.error,
            rawListLength: dataState.rawList.length,
            enabled: isVisible,
            sortState: controller.sortState,
            onAdded: dataState.refetch,
            onCloseBeforeLogin: closePicker,
        })

        const displayList = useMemo(
            () =>
                dataState.list.map((item) => {
                    const mutationKey = buildFavoriteMutationKey(item, controller.activeCategory)

                    if (!(mutationKey in favoriteOptimisticMap)) {
                        return item
                    }

                    const nextFavorite = favoriteOptimisticMap[mutationKey]
                    return {
                        ...item,
                        is_favorite: nextFavorite ? 1 : 0,
                        isFavorite: nextFavorite ? 1 : 0,
                    }
                }),
            [dataState.list, favoriteOptimisticMap],
        )

        const isWsQuoteEnabled = useMarketWsQuoteEnabled()
        const liveQuoteMap = useMiniTickerQuoteMap(
            displayList,
            getContractPickerItemKey,
            isWsQuoteEnabled,
            controller.activeCategory,
        )

        const tagOptions = useMemo(() => {
            if (controller.primaryTab === 'favorites') {
                return []
            }

            return getContractPickerTags(controller.activeCategory)
        }, [controller.activeCategory, controller.primaryTab, language])

        const handleDismiss = useCallback(() => {
            Keyboard.dismiss()
            controller.resetKeyword()
            favoritePendingRef.current.clear()
            setFavoritePendingMap({})
            setFavoriteOptimisticMap({})
            onContractPickerOpenChange?.(false)
        }, [controller.resetKeyword, onContractPickerOpenChange])

        const handleSelectItem = useCallback(
            (item) => {
                const selectionMeta = resolveContractPickerSelectionMeta(
                    item,
                    controller.primaryTab,
                    controller.activeCategory,
                )

                if (selectionMeta.selectionMode === 'cryptoSpot') {
                    const dest = resolveCryptoDigitalItemNav(item, {
                        allowTrade: Boolean(onSelect),
                    })
                    if (dest.type === CRYPTO_DIGITAL_NAV_TYPE.NONE) return

                    if (dest.type === CRYPTO_DIGITAL_NAV_TYPE.TRADE) {
                        onSelect(dest.symbol, {
                            ...selectionMeta,
                            item,
                            category: controller.activeCategory,
                        })
                        ref.current?.close()
                        return
                    }

                    ref.current?.close()
                    navigation.navigate(dest.route, dest.params)
                    return
                }

                if (onSelect) {
                    onSelect(selectionMeta.symbol, {
                        ...selectionMeta,
                        item,
                        category: controller.activeCategory,
                    })
                    ref.current?.close()
                    return
                }

                ref.current?.close()

                if (selectionMeta.selectionMode === 'spot') {
                    navigation.navigate('Stonks100ChartDetailsV2', {
                        symbol: selectionMeta.symbol,
                    })
                    return
                }

                navigation.navigate(
                    'ContractDetails',
                    buildContractDetailsRouteParams({
                        ...item,
                        symbol: selectionMeta.symbol,
                        selectionMode: selectionMeta.selectionMode,
                        marketCategoryKey: controller.activeCategory,
                    }),
                )
            },
            [controller.activeCategory, controller.primaryTab, onSelect, ref],
        )

        const handleToggleFavorite = useCallback(
            (item, isFavorite) => {
                requireLogin(
                    async () => {
                        const nextFavorite = !isFavorite
                        const mutationKey = buildFavoriteMutationKey(
                            item,
                            controller.activeCategory,
                        )

                        if (favoritePendingRef.current.has(mutationKey)) {
                            return
                        }

                        const favoriteType = resolveFavoriteType(item, controller.activeCategory)
                        const rawSymbol = String(item?.symbol ?? '')
                        const favoriteSymbol =
                            favoriteType === 5
                                ? formatMarketCryptoSpotBaseSymbol(rawSymbol).replace(/\.M$/i, '')
                                : rawSymbol.replace(/\.M$/i, '')

                        favoritePendingRef.current.add(mutationKey)
                        setFavoritePendingMap((prev) => ({ ...prev, [mutationKey]: true }))
                        setFavoriteOptimisticMap((prev) => ({
                            ...prev,
                            [mutationKey]: nextFavorite,
                        }))
                        dataState.mutateFavorite(item, nextFavorite)

                        try {
                            if (nextFavorite) {
                                await favoriteAdd({
                                    symbol: favoriteSymbol,
                                    type: favoriteType,
                                })
                                toast.show?.({
                                    message: t('stonks_add_favorite'),
                                    type: 'success',
                                })
                            } else {
                                await favoriteDelete({
                                    symbol: favoriteSymbol,
                                    type: favoriteType,
                                })
                                toast.show?.({
                                    message: t('stonks_remove_favorite'),
                                    type: 'success',
                                })
                            }
                        } catch (error) {
                            setFavoriteOptimisticMap((prev) => {
                                const nextState = { ...prev }
                                delete nextState[mutationKey]
                                return nextState
                            })
                            dataState.refetch()
                            toast.show?.({
                                message: error?.message || t('commonall_error_toast'),
                                type: 'error',
                            })
                        } finally {
                            favoritePendingRef.current.delete(mutationKey)
                            setFavoritePendingMap((prev) => {
                                const nextState = { ...prev }
                                delete nextState[mutationKey]
                                return nextState
                            })
                        }
                    },
                    { stack: 'ContractPage' },
                    () => {
                        closePicker()
                        return new Promise((resolve) => setTimeout(resolve, 350))
                    },
                )
            },
            [closePicker, controller.activeCategory, dataState, requireLogin, t, toast],
        )

        const renderBackdrop = useCallback(
            (backdropProps) => (
                <BottomSheetBackdrop
                    {...backdropProps}
                    style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}
                    disappearsOnIndex={-1}
                    appearsOnIndex={0}
                    pressBehavior="close"
                    opacity={0.3}
                />
            ),
            [],
        )

        return (
            <BottomSheetModal
                ref={ref}
                snapPoints={['87%']}
                onChange={setSheetIndex}
                onAnimate={(_fromIndex, toIndex) => onContractPickerOpenChange?.(toIndex >= 0)}
                onDismiss={handleDismiss}
                backdropComponent={renderBackdrop}
                handleIndicatorStyle={{
                    backgroundColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.3)' : '#D9D9D9',
                }}
                enablePanDownToClose
                enableDynamicSizing={false}
                // Android：与 RN FlatList 纵向手势冲突，会导致列表无法滚动；iOS 可同时拖 sheet
                enableContentPanningGesture={Platform.OS === 'ios'}
                backgroundStyle={{
                    backgroundColor: themeColors.colorBackgroundWindow,
                    borderRadius: scale(25),
                }}
            >
                <View
                    className="flex-1"
                    style={[
                        forceDark ? CONTRACT_DIALOG_DARK_THEME : undefined,
                        {
                            paddingBottom: Math.max(insets.bottom, 12),
                            backgroundColor: themeColors.colorBackgroundWindow,
                        },
                    ]}
                >
                    <View className="mt-[20px]" style={proportStyles.ph20}>
                        <ContractPickerSearchBar
                            value={controller.keywordInput}
                            onChangeText={controller.setKeywordInput}
                            placeholder={searchHintText || t('toptabs_search')}
                            themeColors={themeColors}
                            height={scale(34)}
                            containerClassName="rounded-full"
                            iconSize={scale(16)}
                        />
                    </View>

                    <View style={{ paddingTop: 14 }}>
                        <ContractPickerTopTabs
                            value={controller.primaryTab}
                            tabs={controller.primaryTabs}
                            onChange={controller.setPrimaryTab}
                            themeColors={themeColors}
                        />
                    </View>

                    <View style={[proportStyles.ph20, { flex: 1 }]}>
                        {!favoriteRecommend.shouldHideCategoryFilters ? (
                            <ContractPickerFilterTabs
                                value={controller.activeCategory}
                                options={controller.currentCategories}
                                onChange={controller.setActiveCategory}
                                variant="primary"
                                activePillBackground={controller.primaryTab === 'favorites'}
                            />
                        ) : null}

                        {tagOptions.length > 0 ? (
                            <ContractPickerFilterTabs
                                value={controller.activeTag || 'ALL'}
                                options={tagOptions}
                                onChange={controller.setActiveTag}
                                variant="secondary"
                            />
                        ) : null}

                        <View style={{ flex: 1 }}>
                            {favoriteRecommend.shouldShowRecommendGrid ? (
                                <FavoriteRecommendGrid
                                    title={t('stonks_select_currency')}
                                    items={favoriteRecommend.recommendList}
                                    submitting={favoriteRecommend.submittingFavorites}
                                    onSubmit={favoriteRecommend.submitRecommendFavorites}
                                    submitText={t('stonks_add_to_favorites')}
                                    containerStyle={{ paddingHorizontal: 0 }}
                                    submitButtonType="contrast"
                                    forceDark={forceDark}
                                />
                            ) : favoriteRecommend.shouldLoadRecommendFallback &&
                              favoriteRecommend.recommendLoading ? (
                                <View className="flex-1 items-center justify-center">
                                    <ActivityIndicator size="small" color="#999" />
                                </View>
                            ) : (
                                <ContractPickerList
                                    list={displayList}
                                    quoteMap={isWsQuoteEnabled ? liveQuoteMap : undefined}
                                    loading={dataState.loading}
                                    error={dataState.error}
                                    keyword={controller.keywordInput}
                                    searchHighlightColor={themeColors.colorTextGreenDeep}
                                    language={language}
                                    activeCategory={controller.activeCategory}
                                    primaryTab={controller.primaryTab}
                                    sortState={controller.sortState}
                                    onToggleSort={controller.toggleSortField}
                                    onPressItem={handleSelectItem}
                                    onToggleFavorite={handleToggleFavorite}
                                    favoritePendingMap={favoritePendingMap}
                                    onRetry={dataState.refetch}
                                    forceDark={forceDark}
                                    enabled={isVisible}
                                />
                            )}
                        </View>
                    </View>
                </View>
            </BottomSheetModal>
        )
    },
)

export default ContractDialogV2
