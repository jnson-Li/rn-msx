import React, { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, View, FlatList } from 'react-native'
import AppText from '@/components/AppText'
// import { BottomSheetFlatList } from '@gorhom/bottom-sheet'
import useDebounce from '@/hooks/useDebounce.js'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/useToast.jsx'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import { favoriteAdd, favoriteDelete, getStockContractProducts } from '@/api/contract.js'
import { setCurrentContract } from '@/store/slices/contractslices.js'
import navigation from '@/navigation/navigation'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import { canClick, truncateDecimalTrimZero } from '@/utils/utils.js'
import HeaderComponents from './ContractDialogHeaderComponents'
import ContractDialogContractListItem from './ContractDialogContractListItem'
import { scale, verticalScale } from '@/utils/size-matters'
import { proportStyles } from '@/styles/proportStyles'
import { CONTRACT_DIALOG_DARK_THEME } from './contractDialogDarkTheme'

const CryptoCurrencyListComponents = React.memo(
    ({
        searchText,
        isPollingEnabled,
        sortParams,
        activeIndex,
        onSortChange,
        onCloseDialog,
        onSelect,
        theme,
        forceDark = false,
    }) => {
        const [contractList, setContractList] = useState([])
        const [isLoading, setIsLoading] = useState(false)
        const [isInitialized, setIsInitialized] = useState(false) // 是否已初始化

        const { t } = useTranslation()
        const toast = useToast()
        const dispatch = useDispatch()
        const currentContract = useSelector((state) => state.contract.currentContract)
        const { requireLogin } = useRequireLogin()

        // 防重复点击：2s 内不允许再次触发收藏/取消收藏
        const canClickGuard = useRef(canClick()).current

        const fetchData = async ({
            searchText = '',
            rank = '',
            sortedBy = '',
            isPolling = false,
        } = {}) => {
            if (!isPolling) {
                setIsLoading(true)
            }
            if (isPolling && (!isInitialized || isLoading)) return // 轮询时，未初始化或正在加载则不执行
            if (!isPolling && isLoading) return

            try {
                let params = {
                    pageIndex: 1,
                    pageSize: 200,
                    favorite: 2,
                    coType: 3, // 加密货币
                }

                if (searchText) params.search = searchText
                if (rank) params.rank = rank
                if (sortedBy) params.sorted_by = sortedBy

                const res = await getStockContractProducts(params)
                // 接口可能返回非数组的 list（null/object 等），兜底成数组避免 map/forEach 直接报错
                const list = Array.isArray(res?.data?.list) ? res.data.list : []
                const count = res?.data?.count ?? 0

                if (count !== 0) {
                    if (!isPolling) {
                        setContractList(list)
                    } else {
                        setContractList((prevList) => {
                            const safePrevList = Array.isArray(prevList) ? prevList : []
                            const updateMap = new Map()
                            list.forEach((item) => {
                                updateMap.set(item.id, {
                                    price: item.price,
                                    upDownsScope: item.upDownsScope,
                                })
                            })
                            // 只更新存在的项目，保持本地状态
                            return safePrevList.map((item) => {
                                const update = updateMap.get(item.id)
                                if (update) {
                                    return {
                                        ...item,
                                        price: update.price,
                                        upDownsScope: update.upDownsScope,
                                    }
                                }
                                return item
                            })
                        })
                    }
                } else if (!isPolling) {
                    setContractList([])
                }
            } catch (e) {
                console.warn('获取加密货币数据失败:', e)
            } finally {
                setIsInitialized(true)
                setIsLoading(false)
            }
        }

        const debouncedFetchData = useDebounce(fetchData, 300)

        useEffect(() => {
            setIsInitialized(false)
            if (searchText) {
                debouncedFetchData({ searchText, ...sortParams })
            } else {
                fetchData(sortParams)
            }
        }, [searchText, sortParams])

        useEffect(() => {
            let intervalId = null

            if (isPollingEnabled && isInitialized) {
                intervalId = setInterval(() => {
                    if (searchText) {
                        debouncedFetchData({ searchText, ...sortParams, isPolling: true })
                    } else {
                        fetchData({ ...sortParams, isPolling: true })
                    }
                }, 2000)
            }

            return () => {
                if (intervalId) {
                    clearInterval(intervalId)
                }
            }
        }, [searchText, sortParams, isPollingEnabled, isInitialized])

        const handleAddFavoriteOrCancel = (item) => {
            return requireLogin(
                () => {
                    // 防止短时间重复点击导致重复请求/重复乐观更新
                    if (!canClickGuard()) return null

                    const itemId = item.id
                    const symbol = item.symbol

                    const newFavoriteStatus = !item.is_favorite // 切换收藏状态
                    setContractList((prevList) =>
                        prevList.map((contract) =>
                            contract.id === itemId
                                ? { ...contract, is_favorite: newFavoriteStatus }
                                : contract,
                        ),
                    )

                    if (item.is_favorite) {
                        favoriteDelete({
                            symbol: symbol,
                            type: 3,
                        })
                            .then(() => {
                                toast.show({
                                    message: t('stonks_remove_favorite'),
                                    type: 'success',
                                })
                                if (currentContract?.symbol && symbol === currentContract.symbol) {
                                    dispatch(
                                        setCurrentContract((prev) => ({
                                            ...prev,
                                            is_favorite: 0,
                                        })),
                                    )
                                }
                            })
                            .catch((err) => {
                                setContractList((prevList) =>
                                    prevList.map((contract) =>
                                        contract.id === itemId
                                            ? { ...contract, is_favorite: item.is_favorite }
                                            : contract,
                                    ),
                                )
                                toast.show({
                                    message: err?.message || t('commonall_error_toast'),
                                    type: 'error',
                                })
                                console.warn('取消收藏失败:', err)
                            })
                    } else {
                        favoriteAdd({
                            symbol: symbol,
                            type: 3,
                        })
                            .then(() => {
                                toast.show({
                                    message: t('stonks_add_favorite'),
                                    type: 'success',
                                })
                                if (currentContract?.symbol && symbol === currentContract.symbol) {
                                    dispatch(
                                        setCurrentContract((prev) => ({
                                            ...prev,
                                            is_favorite: 1,
                                        })),
                                    )
                                }
                            })
                            .catch((err) => {
                                setContractList((prevList) =>
                                    prevList.map((contract) =>
                                        contract.id === itemId
                                            ? { ...contract, is_favorite: item.is_favorite }
                                            : contract,
                                    ),
                                )
                                toast.show({
                                    message: err?.message || t('commonall_error_toast'),
                                    type: 'error',
                                })
                                console.warn('添加收藏失败:', err)
                            })
                    }
                },
                { stack: 'ContractPage' },
                () => {
                    onCloseDialog?.()
                    return new Promise((resolve) => setTimeout(resolve, 350))
                },
            )
        }

        const handleSelectContract = useCallback(
            (symbol) => {
                // navigation.navigate('ContractPage', { symbol })
                // navigation.navigate('BottomTabs', {
                //     screen: 'ContractPage',
                //     params: {
                //         symbol: symbol,
                //     },
                // })
                onSelect && onSelect(symbol)
                onCloseDialog?.()
            },
            [onCloseDialog, onSelect],
        )

        return (
            <View className="flex-1" style={forceDark ? CONTRACT_DIALOG_DARK_THEME : undefined}>
                <HeaderComponents onSortChange={onSortChange} activeIndex={activeIndex} />
                <View style={{ height: '88%' }}>
                    <FlatList
                        data={contractList}
                        showsVerticalScrollIndicator={false}
                        keyExtractor={(item) => item.id.toString()}
                        contentContainerStyle={styles.listContent}
                        renderItem={({ item }) => (
                            <ContractDialogContractListItem
                                item={item}
                                forceDark={forceDark}
                                onPressFavorite={handleAddFavoriteOrCancel}
                                onPressItem={(clickedItem) =>
                                    handleSelectContract(String(clickedItem.symbol))
                                }
                            >
                                <View className=" flex-1 flex-row items-center justify-between">
                                    <View className="flex-row items-center gap-2">
                                        <AppText
                                            fontFamily="medium"
                                            className="text-[14px] font-[600] text-[--color-text]"
                                        >
                                            {item.symbol}
                                        </AppText>
                                        <View
                                            style={[
                                                proportStyles.pv2,
                                                proportStyles.ph6,
                                                proportStyles.br4,
                                            ]}
                                            className="bg-[--color-bg-perpetual-t16]"
                                        >
                                            <AppText
                                                fontFamily="medium"
                                                className="text-[--color-text-perpetual] text-center font-[400]"
                                                style={proportStyles.fs12}
                                            >
                                                {t('trade_pricelist_subtab_perpetual')}
                                            </AppText>
                                        </View>
                                    </View>
                                    <View className="flex flex-col items-end">
                                        <AppText
                                            fontFamily="medium"
                                            className="text-[14px] font-[600] text-[--color-text]"
                                            useFontForAllLanguages
                                        >
                                            {'$' +
                                                truncateDecimalTrimZero(
                                                    item.price,
                                                    item.pricePrecision,
                                                )}
                                        </AppText>
                                        <AppText
                                            fontFamily="medium"
                                            useFontForAllLanguages
                                            className={
                                                item.upDownsScope > 0
                                                    ? 'text-[--color-text-up] text-[14px] font-[400]'
                                                    : 'text-[--color-text-down] text-[14px] font-[400]'
                                            }
                                        >
                                            {item.upDownsScope + '%'}
                                        </AppText>
                                    </View>
                                </View>
                            </ContractDialogContractListItem>
                        )}
                        ListEmptyComponent={
                            <View className="items-center justify-center flex-1 py-10">
                                {isLoading || contractList == null ? (
                                    <ActivityIndicator size="small" color="#999" />
                                ) : (
                                    <EmptyText text={t('colisting_list_text_nodata')} />
                                )}
                            </View>
                        }
                    />
                </View>
            </View>
        )
    },
)

function EmptyText({ text }) {
    return (
        <View style={styles.emptyWrap}>
            <NoDataIcon size={108} fill={''} />
            <AppText
                className="text-[--color-text-subtle] text-center"
                style={styles.emptyText}
                fontFamily="regular"
            >
                {text}
            </AppText>
        </View>
    )
}

const styles = {
    listContent: {
        paddingBottom: verticalScale(10),
    },
    emptyWrap: {
        paddingVertical: scale(45),
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyText: {
        fontSize: scale(13),
        marginTop: scale(20),
    },
}

export default CryptoCurrencyListComponents
