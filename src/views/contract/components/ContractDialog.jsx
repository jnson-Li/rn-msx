import React, { useState, useEffect, useRef, forwardRef, useCallback, useMemo } from 'react'
import { BottomSheetModal, BottomSheetBackdrop } from '@gorhom/bottom-sheet'
import { View, Keyboard, TextInput, Platform } from 'react-native'
import { Input } from '@/components/ui'
import Icon from '@/components/Icon'
import TabView from '@/components/TabView'
import { useDispatch, useSelector } from 'react-redux'
import { setContractHeaderActiveTab } from '@/store/slices/userslices.js'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import { shouldHideRwaMarketCategoriesForRegion } from '@/constants/market'
import { scale } from '@/utils/size-matters'
import { proportStyles } from '@/styles/proportStyles'
import FavoritesListComponentsNew from './contract-dialog/ContractDialogFavoritesListComponents'
import RWAContractsListComponentsNew from './contract-dialog/ContractDialogRWAContractsListComponents'
import CryptoCurrencyListComponentsNew from './contract-dialog/ContractDialogCryptoCurrencyListComponents'
import RwaMarketBoardListComponentsNew from './contract-dialog/ContractDialogRwaMarketBoardListComponents'
import { CONTRACT_DIALOG_DARK_THEME } from './contract-dialog/contractDialogDarkTheme'

const CONTRACT_DIALOG_REDUX_TAB = {
    FAVORITES: 0,
    RWA_FUTURES: 1,
    CRYPTO_FUTURES: 2,
}

const CONTRACT_DIALOG_TAB_KEY = {
    FAVORITES: 'contract_tab_favorites',
    RWA_MARKET: 'contract_tab_rwa_market_board',
    RWA_FUTURES: 'contract_tab_rwa_futures',
    CRYPTO_FUTURES: 'contract_tab_crypto_futures',
}

export const CONTRACT_DIALOG_INITIAL_TAB = {
    RWA: 'rwa',
    RWA_FUTURES: 'rwa_futures',
    CRYPTO_FUTURES: 'crypto_futures',
}

const VISIBLE_TAB_ORDER = [
    CONTRACT_DIALOG_TAB_KEY.FAVORITES,
    CONTRACT_DIALOG_TAB_KEY.RWA_MARKET,
    CONTRACT_DIALOG_TAB_KEY.RWA_FUTURES,
    CONTRACT_DIALOG_TAB_KEY.CRYPTO_FUTURES,
]

const HIDE_RWA_VISIBLE_TAB_ORDER = [
    CONTRACT_DIALOG_TAB_KEY.FAVORITES,
    CONTRACT_DIALOG_TAB_KEY.CRYPTO_FUTURES,
]

const TAB_KEY_TO_REDUX_TAB = {
    [CONTRACT_DIALOG_TAB_KEY.FAVORITES]: CONTRACT_DIALOG_REDUX_TAB.FAVORITES,
    [CONTRACT_DIALOG_TAB_KEY.RWA_MARKET]: CONTRACT_DIALOG_REDUX_TAB.CRYPTO_FUTURES,
    [CONTRACT_DIALOG_TAB_KEY.RWA_FUTURES]: CONTRACT_DIALOG_REDUX_TAB.RWA_FUTURES,
    [CONTRACT_DIALOG_TAB_KEY.CRYPTO_FUTURES]: CONTRACT_DIALOG_REDUX_TAB.CRYPTO_FUTURES,
}

const REDUX_TAB_TO_VISIBLE_TAB_KEY = {
    [CONTRACT_DIALOG_REDUX_TAB.FAVORITES]: CONTRACT_DIALOG_TAB_KEY.FAVORITES,
    [CONTRACT_DIALOG_REDUX_TAB.RWA_FUTURES]: CONTRACT_DIALOG_TAB_KEY.RWA_FUTURES,
    [CONTRACT_DIALOG_REDUX_TAB.CRYPTO_FUTURES]: CONTRACT_DIALOG_TAB_KEY.CRYPTO_FUTURES,
}

const INITIAL_TAB_TO_TAB_KEY = {
    [CONTRACT_DIALOG_INITIAL_TAB.RWA]: CONTRACT_DIALOG_TAB_KEY.RWA_MARKET,
    [CONTRACT_DIALOG_INITIAL_TAB.RWA_FUTURES]: CONTRACT_DIALOG_TAB_KEY.RWA_FUTURES,
    [CONTRACT_DIALOG_INITIAL_TAB.CRYPTO_FUTURES]: CONTRACT_DIALOG_TAB_KEY.CRYPTO_FUTURES,
}

const FIXED_DARK_THEME_NAME = 'dark'
const FIXED_DARK_COLORS = jsTheme.dark

function contractDialogReduxTabToVisibleIndex(activeTab, hideRwa) {
    const visibleOrder = hideRwa ? HIDE_RWA_VISIBLE_TAB_ORDER : VISIBLE_TAB_ORDER
    const tabKey = REDUX_TAB_TO_VISIBLE_TAB_KEY[activeTab] ?? CONTRACT_DIALOG_TAB_KEY.FAVORITES
    const index = visibleOrder.indexOf(tabKey)

    return index >= 0 ? index : 0
}

function contractDialogVisibleIndexToRedux(visibleIndex, hideRwa) {
    const visibleOrder = hideRwa ? HIDE_RWA_VISIBLE_TAB_ORDER : VISIBLE_TAB_ORDER
    const tabKey = visibleOrder[visibleIndex] ?? CONTRACT_DIALOG_TAB_KEY.FAVORITES

    return TAB_KEY_TO_REDUX_TAB[tabKey] ?? CONTRACT_DIALOG_REDUX_TAB.FAVORITES
}

function contractDialogInitialTabToVisibleIndex(initialActiveTab, hideRwa) {
    const visibleOrder = hideRwa ? HIDE_RWA_VISIBLE_TAB_ORDER : VISIBLE_TAB_ORDER
    const tabKey = INITIAL_TAB_TO_TAB_KEY[initialActiveTab]
    const index = visibleOrder.indexOf(tabKey)

    return index >= 0 ? index : null
}

function resolveSelectionMode(sourceTabKey, meta) {
    if (sourceTabKey === CONTRACT_DIALOG_TAB_KEY.RWA_MARKET) return 'spot'
    if (sourceTabKey === CONTRACT_DIALOG_TAB_KEY.RWA_FUTURES) return 'rwaContract'
    if (sourceTabKey === CONTRACT_DIALOG_TAB_KEY.CRYPTO_FUTURES) return 'cryptoContract'

    if (sourceTabKey === CONTRACT_DIALOG_TAB_KEY.FAVORITES) {
        if (meta?.coType === 1) return 'rwaContract'
        if (meta?.coType === 2) return 'spot'
        if (meta?.coType === 3) return 'cryptoContract'
    }

    return undefined
}

/** 稳定引用，避免 TabView 在切换 tab 时把 scene 当新组件卸载重装 */
function ContractDialogSceneFavorites({
    sheetVisible,
    searchText,
    isPollingEnabled,
    coType,
    activeIndex,
    onSortChange,
    onCloseDialog,
    theme,
    forceDark,
    onSelect,
    preferSelectionCallback,
    hideRwaForRegion,
}) {
    if (!sheetVisible) return null

    return (
        <FavoritesListComponentsNew
            key={`favorites-${coType}-${hideRwaForRegion ? 'hidden-rwa' : 'full-rwa'}`}
            searchText={searchText}
            isPollingEnabled={isPollingEnabled}
            coType={coType}
            activeIndex={activeIndex}
            onSortChange={onSortChange}
            onCloseDialog={onCloseDialog}
            theme={theme}
            forceDark={forceDark}
            onSelect={onSelect}
            preferSelectionCallback={preferSelectionCallback}
            hideRwaForRegion={hideRwaForRegion}
        />
    )
}

function ContractDialogSceneRwaMarket({
    sheetVisible,
    searchText,
    isPollingEnabled,
    sortParams,
    activeIndex,
    onSortChange,
    onCloseDialog,
    theme,
    forceDark,
    onSelect,
    preferSelectionCallback,
    hideRwaForRegion,
}) {
    if (!sheetVisible) return null

    return (
        <RwaMarketBoardListComponentsNew
            searchText={searchText}
            isPollingEnabled={isPollingEnabled}
            sortParams={sortParams}
            activeIndex={activeIndex}
            onCloseDialog={onCloseDialog}
            onSortChange={onSortChange}
            theme={theme}
            forceDark={forceDark}
            onSelect={onSelect}
            preferSelectionCallback={preferSelectionCallback}
            hideRwaForRegion={hideRwaForRegion}
        />
    )
}

function ContractDialogSceneRwaFutures({
    sheetVisible,
    searchText,
    isPollingEnabled,
    sortParams,
    activeIndex,
    onSortChange,
    onCloseDialog,
    theme,
    forceDark,
    onSelect,
}) {
    if (!sheetVisible) return null

    return (
        <RWAContractsListComponentsNew
            searchText={searchText}
            isPollingEnabled={isPollingEnabled}
            sortParams={sortParams}
            activeIndex={activeIndex}
            onCloseDialog={onCloseDialog}
            onSortChange={onSortChange}
            theme={theme}
            forceDark={forceDark}
            onSelect={onSelect}
        />
    )
}

function ContractDialogSceneCryptoFutures({
    sheetVisible,
    searchText,
    isPollingEnabled,
    sortParams,
    activeIndex,
    onSortChange,
    onCloseDialog,
    theme,
    forceDark,
    onSelect,
}) {
    if (!sheetVisible) return null

    return (
        <CryptoCurrencyListComponentsNew
            searchText={searchText}
            isPollingEnabled={isPollingEnabled}
            sortParams={sortParams}
            activeIndex={activeIndex}
            onCloseDialog={onCloseDialog}
            onSortChange={onSortChange}
            theme={theme}
            forceDark={forceDark}
            onSelect={onSelect}
        />
    )
}

const ContractDialog = forwardRef(
    (
        {
            onSelect,
            initialActiveTab,
            forceDark = false,
            onContractPickerOpenChange,
            preferSelectionCallback = false,
        } = {},
        ref,
    ) => {
        const activeTab = useSelector((state) => state.user.contractHeaderActiveTab) || 0
        const regionCountryCode = useSelector((state) => state.appFlags.regionCountryCode)
        const hideRwaForRegion = shouldHideRwaMarketCategoriesForRegion(regionCountryCode)
        const reduxTheme = useSelector((state) => state.user.theme)
        const theme = forceDark ? FIXED_DARK_THEME_NAME : reduxTheme
        const themeColors = jsTheme[theme]
        const dispatch = useDispatch()
        const { t } = useTranslation()
        const insets = useSafeAreaInsets()

        const [searchContract, setSearchContract] = useState('')
        const [isShow, setIsShow] = useState(-1)
        const isPollingEnabled = isShow === 0
        const [tabSortStates, setTabSortStates] = useState({
            0: { coType: 2, activeIndex: 0 },
            1: { sortParams: {}, activeIndex: 0 },
            3: { sortParams: {}, activeIndex: 0 },
            4: { sortParams: {}, activeIndex: 0 },
        })

        const prevIsShowRef = useRef(isShow)
        const searchInputRef = useRef(null)
        const searchTimerRef = useRef(null)

        const handleSearchChange = useCallback((text) => {
            if (searchTimerRef.current) {
                clearTimeout(searchTimerRef.current)
            }

            searchTimerRef.current = setTimeout(() => {
                setSearchContract(text)
            }, 500)
        }, [])

        const handleDismiss = useCallback(() => {
            Keyboard.dismiss()
            if (searchTimerRef.current) {
                clearTimeout(searchTimerRef.current)
                searchTimerRef.current = null
            }
            setSearchContract('')
            searchInputRef.current?.clear()
            onContractPickerOpenChange?.(false)
        }, [onContractPickerOpenChange])

        useEffect(() => {
            return () => {
                if (searchTimerRef.current) {
                    clearTimeout(searchTimerRef.current)
                }
            }
        }, [])

        useEffect(() => {
            prevIsShowRef.current = isShow
        }, [isShow])

        useEffect(() => {
            if (!hideRwaForRegion || activeTab !== CONTRACT_DIALOG_REDUX_TAB.RWA_FUTURES) return
            dispatch(setContractHeaderActiveTab(CONTRACT_DIALOG_REDUX_TAB.CRYPTO_FUTURES))
        }, [hideRwaForRegion, activeTab, dispatch])

        useEffect(() => {
            if (!hideRwaForRegion) return
            setTabSortStates((prev) => {
                const row = prev[0]
                if (row.coType === 1 || row.coType === 2) {
                    return { ...prev, 0: { ...row, coType: 3, activeIndex: 0 } }
                }
                if (row.coType === 3 && row.activeIndex > 0) {
                    return { ...prev, 0: { ...row, activeIndex: 0 } }
                }
                return prev
            })
        }, [hideRwaForRegion])

        const createSortChangeHandler = useCallback((tabIndex) => {
            return (sortParams, activeIndex) => {
                setTabSortStates((prev) => ({
                    ...prev,
                    [tabIndex]:
                        tabIndex === 0
                            ? { coType: sortParams, activeIndex }
                            : { sortParams, activeIndex },
                }))
            }
        }, [])

        const handleCloseDialog = useCallback(() => {
            ref.current?.close()
        }, [ref])

        const contractDialogVisibleTabIndex = useMemo(
            () =>
                contractDialogInitialTabToVisibleIndex(initialActiveTab, hideRwaForRegion) ??
                contractDialogReduxTabToVisibleIndex(activeTab, hideRwaForRegion),
            [activeTab, hideRwaForRegion, initialActiveTab],
        )
        const visibleTabOrder = useMemo(
            () => (hideRwaForRegion ? HIDE_RWA_VISIBLE_TAB_ORDER : VISIBLE_TAB_ORDER),
            [hideRwaForRegion],
        )
        const [selectedTabKey, setSelectedTabKey] = useState(
            visibleTabOrder[contractDialogVisibleTabIndex] ?? visibleTabOrder[0],
        )

        useEffect(() => {
            const nextTabKey = visibleTabOrder[contractDialogVisibleTabIndex] ?? visibleTabOrder[0]
            setSelectedTabKey((prev) => (prev === nextTabKey ? prev : nextTabKey))
        }, [contractDialogVisibleTabIndex, visibleTabOrder])

        const handleSelect = useCallback(
            (symbol, meta = {}) => {
                const sourceTabKey =
                    meta?.sourceTabKey ??
                    selectedTabKey ??
                    visibleTabOrder[contractDialogVisibleTabIndex] ??
                    CONTRACT_DIALOG_TAB_KEY.FAVORITES

                onSelect?.(symbol, {
                    ...meta,
                    sourceTabKey,
                    selectionMode: resolveSelectionMode(sourceTabKey, meta),
                })
            },
            [contractDialogVisibleTabIndex, onSelect, selectedTabKey, visibleTabOrder],
        )

        const tabs = useMemo(() => {
            const tabDefinitions = [
                {
                    key: CONTRACT_DIALOG_TAB_KEY.FAVORITES,
                    title: t('swaptrade_market_item_favorites'),
                    component: ContractDialogSceneFavorites,
                    customProps: {
                        sheetVisible: isShow === 0,
                        searchText: searchContract,
                        isPollingEnabled:
                            isPollingEnabled && activeTab === CONTRACT_DIALOG_REDUX_TAB.FAVORITES,
                        coType: tabSortStates[0].coType,
                        activeIndex: tabSortStates[0].activeIndex,
                        onSortChange: createSortChangeHandler(0),
                        onCloseDialog: handleCloseDialog,
                        theme,
                        forceDark,
                        onSelect: handleSelect,
                        preferSelectionCallback,
                        hideRwaForRegion,
                    },
                },
                {
                    key: CONTRACT_DIALOG_TAB_KEY.RWA_MARKET,
                    title: t('market_category_rwa'),
                    component: ContractDialogSceneRwaMarket,
                    customProps: {
                        sheetVisible: isShow === 0,
                        searchText: searchContract,
                        isPollingEnabled:
                            isPollingEnabled &&
                            activeTab === CONTRACT_DIALOG_REDUX_TAB.CRYPTO_FUTURES,
                        sortParams: tabSortStates[4].sortParams,
                        activeIndex: tabSortStates[4].activeIndex,
                        onCloseDialog: handleCloseDialog,
                        onSortChange: createSortChangeHandler(4),
                        theme,
                        forceDark,
                        onSelect: handleSelect,
                        preferSelectionCallback,
                        hideRwaForRegion,
                    },
                },
                {
                    key: CONTRACT_DIALOG_TAB_KEY.RWA_FUTURES,
                    title: 'RWA' + t('trade_chart_function_filter_options_futures'),
                    component: ContractDialogSceneRwaFutures,
                    customProps: {
                        sheetVisible: isShow === 0,
                        searchText: searchContract,
                        isPollingEnabled:
                            isPollingEnabled && activeTab === CONTRACT_DIALOG_REDUX_TAB.RWA_FUTURES,
                        sortParams: tabSortStates[1].sortParams,
                        activeIndex: tabSortStates[1].activeIndex,
                        onCloseDialog: handleCloseDialog,
                        onSortChange: createSortChangeHandler(1),
                        theme,
                        forceDark,
                        onSelect: handleSelect,
                    },
                },
                {
                    key: CONTRACT_DIALOG_TAB_KEY.CRYPTO_FUTURES,
                    title: t('market_category_crypto_futures'),
                    component: ContractDialogSceneCryptoFutures,
                    customProps: {
                        sheetVisible: isShow === 0,
                        searchText: searchContract,
                        isPollingEnabled:
                            isPollingEnabled &&
                            activeTab === CONTRACT_DIALOG_REDUX_TAB.CRYPTO_FUTURES,
                        sortParams: tabSortStates[3].sortParams,
                        activeIndex: tabSortStates[3].activeIndex,
                        onCloseDialog: handleCloseDialog,
                        onSortChange: createSortChangeHandler(3),
                        theme,
                        forceDark,
                        onSelect: handleSelect,
                    },
                },
            ]

            return hideRwaForRegion
                ? tabDefinitions.filter(
                      (tab) =>
                          tab.key !== CONTRACT_DIALOG_TAB_KEY.RWA_FUTURES &&
                          tab.key !== CONTRACT_DIALOG_TAB_KEY.RWA_MARKET,
                  )
                : tabDefinitions
        }, [
            searchContract,
            isPollingEnabled,
            activeTab,
            tabSortStates,
            createSortChangeHandler,
            handleCloseDialog,
            theme,
            forceDark,
            isShow,
            hideRwaForRegion,
            handleSelect,
            preferSelectionCallback,
            t,
        ])

        const snapPoints = useMemo(() => ['90%'], [])

        const handleSheetIndexChange = useCallback((index) => {
            setIsShow(index)
        }, [])

        const handleSheetAnimate = useCallback(
            (_fromIndex, toIndex) => {
                onContractPickerOpenChange?.(toIndex >= 0)
            },
            [onContractPickerOpenChange],
        )

        const renderBackdrop = useCallback(
            (backdropProps) => (
                <BottomSheetBackdrop
                    {...backdropProps}
                    style={{ backgroundColor: 'rgba(80, 80, 80, 0.8)' }}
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
                snapPoints={snapPoints}
                onChange={handleSheetIndexChange}
                onAnimate={handleSheetAnimate}
                onDismiss={handleDismiss}
                handleIndicatorStyle={{ backgroundColor: themeColors.colorText }}
                backdropComponent={renderBackdrop}
                enablePanDownToClose={true}
                // Android：与 RN FlatList 纵向手势冲突，会导致列表无法滚动；iOS 可同时拖 sheet
                enableContentPanningGesture={Platform.OS === 'ios'}
                enableDynamicSizing={false}
                backgroundStyle={{
                    backgroundColor: themeColors.bgColor,
                    borderRadius: scale(25),
                }}
            >
                <View className="flex-1" style={forceDark ? CONTRACT_DIALOG_DARK_THEME : undefined}>
                    <View className="mt-[20px]" style={[proportStyles.ph20]}>
                        <View
                            className="py-2 rounded-[8px]"
                            style={{ backgroundColor: themeColors.colorBackgroundPrimary50 }}
                        >
                            <Input
                                variant="outline"
                                size="md"
                                isDisabled={false}
                                isInvalid={false}
                                isReadOnly={false}
                                className="w-full border-0"
                            >
                                <Icon
                                    size={scale(20)}
                                    className="ml-4 text-[--color-text]"
                                    icon="&#xe620;"
                                />
                                <TextInput
                                    ref={searchInputRef}
                                    onChangeText={handleSearchChange}
                                    placeholder={t('stonks_search_name_or_code')}
                                    placeholderTextColor={themeColors.colorTextSubtleWeak}
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    keyboardType="default"
                                    returnKeyType="search"
                                    style={{
                                        flex: 1,
                                        height: '100%',
                                        paddingHorizontal: 12,
                                        paddingVertical: 0,
                                        fontSize: 16,
                                        color: themeColors.colorText,
                                    }}
                                />
                            </Input>
                        </View>
                    </View>
                    <View className="w-full" style={[proportStyles.ph20, { flex: 1 }]}>
                        <TabView
                            key={`contract-dialog-tabs-${hideRwaForRegion}`}
                            tabs={tabs}
                            border="partial"
                            independent={true}
                            themeOverride={forceDark ? FIXED_DARK_THEME_NAME : undefined}
                            initialTab={contractDialogVisibleTabIndex}
                            textSize="sm"
                            onChange={(index) => {
                                setSelectedTabKey(
                                    visibleTabOrder[index] ?? CONTRACT_DIALOG_TAB_KEY.FAVORITES,
                                )
                                dispatch(
                                    setContractHeaderActiveTab(
                                        contractDialogVisibleIndexToRedux(index, hideRwaForRegion),
                                    ),
                                )
                            }}
                        />
                    </View>
                </View>
            </BottomSheetModal>
        )
    },
)

export default ContractDialog
