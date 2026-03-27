import React, { useState, useEffect, useRef, forwardRef, useCallback, useMemo } from 'react'
import { BottomSheetModal, BottomSheetBackdrop } from '@gorhom/bottom-sheet'
import { View } from 'react-native'
import { Input, InputField } from '@/components/ui'
import Icon from '@/components/Icon'
import TabView from '@/components/TabView'
import { useDispatch, useSelector } from 'react-redux'
import { setContractHeaderActiveTab } from '@/store/slices/userslices.js'
import { setCurrentContract } from '@/store/slices/contractslices.js'
import { getStockContractDetailBySymbol } from '@/api/contract.js'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import { shouldHideRwaMarketCategoriesForRegion } from '@/constants/market'
import { scale } from '@/utils/size-matters'
import FavoritesListComponentsNew from './contract-dialog/ContractDialogFavoritesListComponents'
import RWAContractsListComponentsNew from './contract-dialog/ContractDialogRWAContractsListComponents'
import CryptoCurrencyListComponentsNew from './contract-dialog/ContractDialogCryptoCurrencyListComponents'
import RwaMarketBoardListComponentsNew from './contract-dialog/ContractDialogRwaMarketBoardListComponents'

function contractDialogReduxTabToVisibleIndex(activeTab, hideRwa) {
    if (!hideRwa) return activeTab
    if (activeTab === 0) return 0
    if (activeTab === 1) return 1
    if (activeTab === 2) return 1
    return 0
}

function contractDialogVisibleIndexToRedux(visibleIndex, hideRwa) {
    if (!hideRwa) {
        return visibleIndex === 3 ? 2 : visibleIndex
    }
    if (visibleIndex === 0) return 0
    if (visibleIndex === 1) return 2
    return 0
}

const ContractDialog = forwardRef((props, ref) => {
    const activeTab = useSelector((state) => state.user.contractHeaderActiveTab) || 0
    const regionCountryCode = useSelector((state) => state.appFlags.regionCountryCode)
    const hideRwaForRegion = shouldHideRwaMarketCategoriesForRegion(regionCountryCode)
    const theme = useSelector((state) => state.user.theme)
    const currentContract = useSelector((state) => state.contract.currentContract)
    const symbol = currentContract?.symbol

    const dispatch = useDispatch()
    const { t } = useTranslation()
    const insets = useSafeAreaInsets()

    const [searchContract, setSearchContract] = useState('')
    const [isShow, setIsShow] = useState(-1)
    const [isPollingEnabled, setIsPollingEnabled] = useState(false)
    const [tabSortStates, setTabSortStates] = useState({
        0: { coType: 1, activeIndex: 0 },
        1: { sortParams: {}, activeIndex: 0 },
        3: { sortParams: {}, activeIndex: 0 },
        4: { sortParams: {}, activeIndex: 0 },
    })

    const prevIsShowRef = useRef(isShow)

    const handleSearchChange = useCallback((text) => {
        setSearchContract(text)
    }, [])

    useEffect(() => {
        setIsPollingEnabled(isShow === 0)

        const closedFromOpen = prevIsShowRef.current === 0 && isShow === -1
        prevIsShowRef.current = isShow

        if (!closedFromOpen || !symbol) return

        let cancelled = false
        ;(async () => {
            try {
                const res = await getStockContractDetailBySymbol(symbol)
                if (cancelled) return
                dispatch(setCurrentContract({ ...res.data }))
            } catch (error) {
                console.warn('获取合约详情失败:', error)
            }
        })()

        return () => {
            cancelled = true
        }
    }, [isShow, symbol, dispatch])

    useEffect(() => {
        if (!hideRwaForRegion || activeTab !== 1) return
        dispatch(setContractHeaderActiveTab(2))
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

    const tabs = useMemo(() => {
        const tabDefinitions = [
            {
                key: 'contract_tab_favorites',
                title: t('swaptrade_market_item_favorites'),
                component: () =>
                    isShow === 0 ? (
                        <FavoritesListComponentsNew
                            searchText={searchContract}
                            isPollingEnabled={isPollingEnabled && activeTab === 0}
                            coType={tabSortStates[0].coType}
                            activeIndex={tabSortStates[0].activeIndex}
                            onSortChange={createSortChangeHandler(0)}
                            onCloseDialog={handleCloseDialog}
                            theme={theme}
                            hideRwaForRegion={hideRwaForRegion}
                        />
                    ) : null,
            },
            {
                key: 'contract_tab_rwa_futures',
                title: 'RWA' + t('trade_chart_function_filter_options_futures'),
                component: () =>
                    isShow === 0 ? (
                        <RWAContractsListComponentsNew
                            searchText={searchContract}
                            isPollingEnabled={isPollingEnabled && activeTab === 1}
                            sortParams={tabSortStates[1].sortParams}
                            activeIndex={tabSortStates[1].activeIndex}
                            onCloseDialog={handleCloseDialog}
                            onSortChange={createSortChangeHandler(1)}
                            theme={theme}
                        />
                    ) : null,
            },
            {
                key: 'contract_tab_crypto_futures',
                title: t('market_category_crypto_futures'),
                component: () =>
                    isShow === 0 ? (
                        <CryptoCurrencyListComponentsNew
                            searchText={searchContract}
                            isPollingEnabled={isPollingEnabled && activeTab === 2}
                            sortParams={tabSortStates[3].sortParams}
                            activeIndex={tabSortStates[3].activeIndex}
                            onCloseDialog={handleCloseDialog}
                            onSortChange={createSortChangeHandler(3)}
                            theme={theme}
                        />
                    ) : null,
            },
            {
                key: 'contract_tab_rwa_market_board',
                title: t('market_category_rwa'),
                component: () =>
                    isShow === 0 ? (
                        <RwaMarketBoardListComponentsNew
                            searchText={searchContract}
                            isPollingEnabled={isPollingEnabled && activeTab === 2}
                            sortParams={tabSortStates[4].sortParams}
                            activeIndex={tabSortStates[4].activeIndex}
                            onCloseDialog={handleCloseDialog}
                            onSortChange={createSortChangeHandler(4)}
                            theme={theme}
                            hideRwaForRegion={hideRwaForRegion}
                        />
                    ) : null,
            },
        ]

        return hideRwaForRegion
            ? tabDefinitions.filter(
                  (tab) =>
                      tab.key !== 'contract_tab_rwa_futures' &&
                      tab.key !== 'contract_tab_rwa_market_board',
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
        isShow,
        hideRwaForRegion,
        t,
    ])

    const contractDialogVisibleTabIndex = useMemo(
        () => contractDialogReduxTabToVisibleIndex(activeTab, hideRwaForRegion),
        [activeTab, hideRwaForRegion],
    )

    const snapPoints = useMemo(() => ['90%'], [])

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
            onChange={setIsShow}
            handleIndicatorStyle={{ backgroundColor: jsTheme[theme].colorText }}
            backdropComponent={renderBackdrop}
            enablePanDownToClose={true}
            enableContentPanningGesture={false}
            enableDynamicSizing={false}
            backgroundStyle={{
                backgroundColor: jsTheme[theme].bgColor,
                borderRadius: scale(25),
            }}
        >
            <View className="flex-1" style={{ paddingBottom: insets.bottom }}>
                <View className="px-3 mt-[20px]">
                    <View className="py-2 bg-[--color-background-primary50] rounded-[8px]">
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
                            <InputField
                                value={searchContract}
                                onChangeText={handleSearchChange}
                                placeholder={t('stonks_search_name_or_code')}
                                placeholderTextColor="#afafaf"
                                className="text-[--color-text-subtle-weak]"
                            />
                        </Input>
                    </View>
                </View>
                <View className="w-full px-3" style={{ flex: 1 }}>
                    <TabView
                        tabs={tabs}
                        border="partial"
                        independent={true}
                        initialTab={contractDialogVisibleTabIndex}
                        textSize="sm"
                        onChange={(index) => {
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
})

export default ContractDialog
