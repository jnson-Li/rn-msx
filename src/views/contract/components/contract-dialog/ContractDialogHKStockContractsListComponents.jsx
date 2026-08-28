import React, { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Image, TouchableOpacity, View, FlatList } from 'react-native'
import AppText from '@/components/AppText'
// import { BottomSheetFlatList } from '@gorhom/bottom-sheet'
import SettingRow from '@/components/SettingRow'
import useDebounce from '@/hooks/useDebounce.js'
import { useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/useToast.jsx'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import {
    favoriteAdd,
    favoriteDelete,
    getStockContractDetailBySymbol,
    getStockContractProducts,
} from '@/api/contract.js'
import { setContractSelected, setCurrentContract } from '@/store/slices/contractslices.js'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
import { canClick } from '@/utils/utils.js'
import HeaderComponents from './ContractDialogHeaderComponents'
import { scale, verticalScale } from '@/utils/size-matters'

const HKStockContractsListComponents = React.memo(
    ({
        searchText,
        isPollingEnabled,
        sortParams,
        activeIndex,
        onSortChange,
        onCloseDialog,
        theme,
    }) => {
        const [contractList, setContractList] = useState([])
        const [isLoading, setIsLoading] = useState(false)
        const [isInitialized, setIsInitialized] = useState(false) // 是否已初始化

        const { t } = useTranslation()
        const toast = useToast()
        const dispatch = useDispatch()
        const { requireLogin } = useRequireLogin()

        // 防重复点击：2s 内不允许再次触发收藏/取消收藏
        const canClickGuard = useRef(canClick()).current

        const fetchData = async ({
            searchText = '',
            rank = '',
            sortedBy = '',
            isPolling = false,
        } = {}) => {
            setIsLoading(true)
            if (isPolling && (!isInitialized || isLoading)) return // 轮询时，未初始化或正在加载则不执行
            if (!isPolling && isLoading) return
            if (isPolling) setIsLoading(false) // 轮询时不显示加载中

            try {
                let params = {
                    pageIndex: 1,
                    pageSize: 200,
                    favorite: 2,
                    coType: 2, // 港股合约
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
                console.warn('获取港股合约数据失败:', e)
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
                            type: 2,
                        })
                            .then(() => {
                                toast.show({
                                    message: t('stonks_remove_favorite'),
                                    type: 'success',
                                    // duration: 2000,
                                    // position: 'top',
                                    // offset: -80,
                                })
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
                            type: 2,
                        })
                            .then(() => {
                                toast.show({
                                    message: t('stonks_add_favorite'),
                                    type: 'success',
                                    // duration: 2000,
                                    // position: 'top',
                                    // offset: -80,
                                })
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
            async (symbol) => {
                dispatch(setContractSelected(symbol))
                const _fetchedAt = Date.now()
                try {
                    const res = await getStockContractDetailBySymbol(symbol)
                    dispatch(setCurrentContract({ ...res.data, _fetchedAt }))
                } catch (error) {
                    console.warn('获取合约详情失败:', error)
                } finally {
                    onCloseDialog?.()
                }
            },
            [dispatch, onCloseDialog],
        )

        return (
            <View>
                <HeaderComponents onSortChange={onSortChange} activeIndex={activeIndex} />
                <View style={{ height: '88%' }}>
                    <FlatList
                        data={contractList}
                        showsVerticalScrollIndicator={false}
                        keyExtractor={(item) => item.id.toString()}
                        contentContainerStyle={styles.listContent}
                        renderItem={({ item }) => (
                            <View className="flex-row items-center">
                                <TouchableOpacity
                                    hitSlop={styles.favoriteHitSlop}
                                    onPress={() => handleAddFavoriteOrCancel(item)}
                                >
                                    {item.is_favorite ? (
                                        // 收藏图标
                                        <AppText
                                            fontFamily="medium"
                                            className="iconfont text-[--color-text-warning]"
                                            style={styles.favoriteIcon}
                                        >
                                            &#xe604;
                                        </AppText>
                                    ) : (
                                        // 未收藏图标
                                        <AppText
                                            fontFamily="medium"
                                            className="iconfont text-[--color-text]"
                                            style={styles.favoriteIcon}
                                        >
                                            &#xe603;
                                        </AppText>
                                    )}
                                </TouchableOpacity>
                                <TouchableOpacity
                                    onPress={() => handleSelectContract(String(item.symbol))}
                                    className={`py-2.5 px-2 flex-1`}
                                >
                                    <SettingRow
                                        leftContent={{
                                            value: item.symbol,
                                            weight: 'bold',
                                        }}
                                        rightContent={{
                                            value: '$' + item.price,
                                            weight: 'bold',
                                        }}
                                    />
                                    <SettingRow
                                        leftContent={{
                                            value: item.name,
                                            color: 'grey',
                                            width: '80%',
                                        }}
                                        rightContent={{
                                            value: item.upDownsScope + '%',
                                            color: item.upDownsScope > 0 ? 'green' : 'red',
                                        }}
                                    />
                                </TouchableOpacity>
                            </View>
                        )}
                        ListEmptyComponent={
                            <View className="items-center justify-center flex-1 py-10">
                                {isLoading ? (
                                    <ActivityIndicator size="small" color="#999" />
                                ) : (
                                    <View className="flex-col items-center justify-center flex-1">
                                        <Image
                                            source={theme == 'light' ? frameLightPic : frameDarkPic}
                                            style={styles.emptyImage}
                                            contentFit="contain"
                                        />
                                        <AppText
                                            fontFamily="medium"
                                            className="text-[16px] font-medium text-center text-[--color-text]"
                                        >
                                            {t('colisting_list_text_nodata')}
                                        </AppText>
                                    </View>
                                )}
                            </View>
                        }
                    />
                </View>
            </View>
        )
    },
)

const styles = {
    listContent: {
        paddingBottom: verticalScale(10),
    },
    favoriteHitSlop: {
        top: verticalScale(20),
        bottom: verticalScale(20),
        left: scale(20),
        right: scale(20),
    },
    favoriteIcon: {
        fontSize: scale(22),
    },
    emptyImage: {
        width: scale(200),
        height: scale(200),
    },
}

export default HKStockContractsListComponents
