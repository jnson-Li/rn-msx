import React, { useState, useEffect, forwardRef, useCallback, useMemo, useRef } from 'react'
import BottomSheet, {
    BottomSheetModal,
    BottomSheetBackdrop,
    BottomSheetFlatList,
} from '@gorhom/bottom-sheet'
import SettingRow from '@/components/SettingRow'
import Icon from '@/components/Icon'
import { Pressable, View, FlatList, Image, TouchableOpacity, ActivityIndicator } from 'react-native'
import { Input, InputField } from '@/components/ui'
import { Text } from 'react-native'
import {
    getStockContractProducts,
    favoriteAdd,
    favoriteDelete,
    getStockContractDetailBySymbol,
} from '@/api/contract.js'
import { useDispatch, useSelector } from 'react-redux'
import {
    setContractSelected,
    setCurrentContract,
    setContractListStore,
} from '@/store/slices/contractslices.js'
import { setContractHeaderActiveTab } from '@/store/slices/userslices.js'
import useDebounce from '@/hooks/useDebounce.js'
import TabView from '@/components/TabView'
import { useToast } from '@/hooks/useToast.jsx'
import { useTranslation } from 'react-i18next'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
import { jsTheme } from '@/theme/jstheme'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import FavoriteIcon from '@/assets/icon/FavoriteIcon'
import { t } from 'i18next'
import { shouldHideRwaMarketCategoriesForRegion } from '@/constants/market'
import { canClick, truncateDecimalTrimZero } from '@/utils/utils.js'
import { getRwaData } from '@/api/us-trade.js'
import Blurred3DBadge from '@/components/Blurred3DImage'

// --- REGION-RWA-FILTER begin（合约弹窗：美国等地区隐藏 RWA 合约 Tab / 收藏内 RWA 筛选项；回退：删本块及文件中其它 REGION-RWA-FILTER 标记）---
/** Redux 存 0=收藏 1=RWA合约 2=币币合约；隐藏 RWA 时界面只有两 Tab，下标与 Redux 不一致，需映射 */
function contractDialogReduxTabToVisibleIndex(activeTab, hideRwa) {
    if (!hideRwa) return activeTab
    if (activeTab === 0) return 0
    if (activeTab === 1) return 1
    if (activeTab === 2) return 1
    return 0
}
function contractDialogVisibleIndexToRedux(visibleIndex, hideRwa) {
    if (!hideRwa) {
        // [REGION-RWA-FILTER] 新增 Tab（展示 getRwaData 的 RWA 数据）不在 Redux 中，用 crypto tab=2 占位
        return visibleIndex === 3 ? 2 : visibleIndex
    }
    if (visibleIndex === 0) return 0
    if (visibleIndex === 1) return 2
    return 0
}
// --- REGION-RWA-FILTER end ---

/** 自选第三列「RWA」（对应主 Tab 的 RWA 看板）：不请求列表接口，仅空数据 */
const FAVORITE_SUBTAB_RWA_BOARD = 0

// 头部排序组件
const HeaderComponents = React.memo(
    ({ onSortChange, activeIndex = 0, favorite = false, hideRwaForRegion = false }) => {
        // 自选：[REGION-RWA-FILTER] 美国等地区隐藏 RWA 合约 + RWA 看板，只保留币币合约
        const header = favorite
            ? hideRwaForRegion
                ? [t('market_category_crypto_futures')]
                : [
                      'RWA ' + t('trade_chart_function_filter_options_futures'),
                      t('market_category_crypto_futures'),
                      t('market_category_rwa'),
                  ]
            : [
                  t('commonall_column_tab_all'),
                  t('chart_tooltip_triggerprice_lastprice'),
                  t('stonks_top_gainers'),
                  t('stonks_top_losers'),
              ]
        // const header = favorite ? ['加密货币'] : ['全部', '最新', '涨幅榜', '跌幅榜'] // 隐藏美股
        const getSortParams = (index) => {
            switch (index) {
                case 0:
                    return {}
                case 1:
                    return { rank: 'desc', sortedBy: 'newest' }
                case 2:
                    return { rank: 'desc', sortedBy: 'upDownsScope' }
                case 3:
                    return { rank: 'asc', sortedBy: 'upDownsScope' }
                default:
                    return {}
            }
        }

        const getFavoriteParams = (index) => {
            if (hideRwaForRegion) return 3 // 仅币币列，coType 固定 3
            switch (index) {
                case 0:
                    return 1 // RWA 合约
                case 1:
                    return 3 // 币币合约
                case 2:
                    return FAVORITE_SUBTAB_RWA_BOARD // RWA（自选内固定空列表）
                default:
                    return 1
            }
        }

        const handleSort = (index) => {
            if (favorite) {
                onSortChange?.(getFavoriteParams(index), hideRwaForRegion ? 0 : index)
            } else {
                onSortChange?.(getSortParams(index), index)
            }
        }

        return (
            <View className="w-full ">
                <View className="flex-row">
                    {header.map((item, index) => (
                        <TouchableOpacity
                            key={index}
                            style={{
                                paddingHorizontal: 10,
                                paddingVertical: 5,
                                paddingLeft: index === 0 && 0,
                            }}
                            hitSlop={{ top: 20, bottom: 20, left: 10, right: 10 }}
                            onPress={() => handleSort(index)}
                        >
                            <Text
                                className={`text-[${activeIndex === index ? '--color-text' : '--color-text-subtle'}] text-[14px]`}
                            >
                                {item}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
                <View style={{ paddingBottom: 10 }}>
                    <SettingRow
                        leftContent={{
                            value: '#' + t('swaptrade_market_item_name'),
                            size: 'sm',
                        }}
                        rightContent={{
                            value: t('swaptrade_market_price_24hchange'),
                            size: 'sm',
                        }}
                    />
                </View>
            </View>
        )
    },
)

// 收藏列表
const FavoritesListComponents = React.memo(
    ({
        searchText,
        isPollingEnabled,
        coType,
        activeIndex,
        onSortChange,
        onCloseDialog,
        theme,
        hideRwaForRegion = false,
    }) => {
        const [contractList, setContractList] = useState(null)
        const [isLoading, setIsLoading] = useState(false)
        const [isInitialized, setIsInitialized] = useState(false) // 是否已初始化
        const { t } = useTranslation()
        const dispatch = useDispatch()
        const toast = useToast()
        const fetchData = async ({ searchText = '', coType = 1, isPolling = false } = {}) => {
            // [自选三列] 第三列 RWA：空数据，不调接口
            if (coType === FAVORITE_SUBTAB_RWA_BOARD) {
                if (!isPolling) {
                    setContractList([])
                    setIsInitialized(true)
                    setIsLoading(false)
                }
                return
            }
            // 美国等地区：主 Tab 已隐藏 RWA 合约，自选第一列也不请求
            if (hideRwaForRegion && coType === 1) {
                if (!isPolling) {
                    setContractList([])
                    setIsInitialized(true)
                    setIsLoading(false)
                }
                return
            }

            if (!isPolling) {
                setIsLoading(true)
            }
            if (isPolling && (!isInitialized || isLoading)) return
            if (!isPolling && isLoading) return

            try {
                let params = {
                    pageIndex: 1,
                    pageSize: 200,
                    favorite: 1, // 收藏列表
                    coType: coType, // 合约类型
                }
                if (searchText) params.search = searchText

                const res = await getStockContractProducts(params)
                // 接口可能返回非数组的 list（null/object 等），兜底成数组避免 map/forEach 直接报错
                const list = Array.isArray(res?.data?.list) ? res.data.list : []
                const count = res?.data?.count ?? 0
                if (count !== 0) {
                    if (!isPolling) {
                        // 处理非轮询情况下的数据
                        if (coType === 1) {
                            // 美股合约需要加上后缀
                            const modifiedData = list.map((item) => {
                                return {
                                    ...item,
                                    symbol: item.symbol + '.M-USD',
                                }
                            })
                            setContractList(modifiedData)
                        } else {
                            setContractList(list)
                        }
                    } else {
                        // TODO: 轮询时
                        setContractList((prevList) => {
                            const updateMap = new Map()
                            list.forEach((item) => {
                                updateMap.set(item.id, {
                                    price: item.price,
                                    upDownsScope: item.upDownsScope,
                                })
                            })

                            return prevList.map((item) => {
                                const updateItem = updateMap.get(item.id)
                                return updateItem ? { ...item, ...updateItem } : item
                            })
                        })
                    }
                } else if (!isPolling) {
                    setContractList([])
                }
            } catch (e) {
                console.warn('获取收藏数据失败:', e)
            } finally {
                setIsInitialized(true)
                setIsLoading(false)
            }
        }

        const debouncedFetchData = useDebounce(fetchData, 300)

        useEffect(() => {
            setIsInitialized(false)
            if (searchText) {
                debouncedFetchData({ searchText, coType })
            } else {
                fetchData({ coType })
            }
        }, [searchText, coType])

        useEffect(() => {
            let intervalId = null

            // [自选三列] 第三列与美国区第一列不轮询
            const shouldPollFavorites =
                isPollingEnabled &&
                isInitialized &&
                coType !== FAVORITE_SUBTAB_RWA_BOARD &&
                !(hideRwaForRegion && coType === 1)

            if (shouldPollFavorites) {
                intervalId = setInterval(() => {
                    if (searchText) {
                        debouncedFetchData({ searchText, coType, isPolling: true })
                    } else {
                        fetchData({ coType, isPolling: true })
                    }
                }, 2000)
            }

            return () => {
                if (intervalId) {
                    console.log('收藏清除定时器')
                    clearInterval(intervalId)
                }
            }
        }, [isPollingEnabled, isInitialized, coType, hideRwaForRegion, searchText])

        const handleInitAndReload = useCallback(() => {
            if (searchText) {
                debouncedFetchData({ searchText, coType })
            } else {
                fetchData({ coType })
            }
        }, [searchText, coType])

        const handleCanlcelFavorite = useCallback(
            (item) => {
                // [自选三列] cotype为RWA 或者 美国等地区 隐藏时 不展示
                if (coType === FAVORITE_SUBTAB_RWA_BOARD || (hideRwaForRegion && coType === 1)) {
                    return
                }
                const itemId = item.id
                const symbol = coType === 1 ? item.symbol.replace('.M-USD', '') : item.symbol
                favoriteDelete({
                    symbol: symbol,
                    type: coType === 3 ? 3 : 2, // 2: RWA合约 || 港股 3: 加密货币
                })
                    .then((res) => {
                        toast.show({
                            message: '取消收藏',
                            type: 'success',
                            duration: 2000,
                            position: 'top',
                            offset: -80,
                        })
                        setContractList((prevList) =>
                            prevList.filter((contract) => contract.id !== itemId),
                        )
                    })
                    .catch((err) => {
                        console.warn('取消收藏失败:', err)
                    })
            },
            [coType, hideRwaForRegion],
        )

        const handleSelectContract = useCallback(
            async (symbol) => {
                if (coType === FAVORITE_SUBTAB_RWA_BOARD || (hideRwaForRegion && coType === 1)) {
                    return
                }
                let filterSymbol = symbol
                if (coType === 1) {
                    filterSymbol = String(symbol).replace('.M-USD', '')
                }
                dispatch(setContractSelected(filterSymbol))
                try {
                    const res = await getStockContractDetailBySymbol(filterSymbol)
                    dispatch(setCurrentContract({ ...res.data }))
                } catch (error) {
                    console.warn('获取合约详情失败:', error)
                } finally {
                    onCloseDialog?.()
                }
            },
            [dispatch, coType, hideRwaForRegion, onCloseDialog],
        )

        return (
            <View>
                <HeaderComponents
                    onSortChange={onSortChange}
                    activeIndex={activeIndex}
                    favorite={true}
                    hideRwaForRegion={hideRwaForRegion}
                />
                <View style={{ height: '88%' }}>
                    <BottomSheetFlatList
                        data={contractList}
                        showsVerticalScrollIndicator={false}
                        keyExtractor={(item) => item.id.toString()}
                        contentContainerStyle={{ paddingBottom: 10 }}
                        renderItem={({ item }) => (
                            <View className="flex-row items-center">
                                <TouchableOpacity
                                    hitSlop={20}
                                    onPress={() => handleCanlcelFavorite(item)}
                                >
                                    {/* 收藏图标 */}
                                    <FavoriteIcon
                                        borderColor={item.is_favorite ? '#FEAE2B' : '#afafaf'}
                                        fillColor={item.is_favorite ? '#FEAE2B' : '#fff'}
                                        size={22}
                                    />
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
                                <Text className="text-[--color-text-subtle]">
                                    {isLoading || contractList == null ? (
                                        <ActivityIndicator size="small" color="#999" />
                                    ) : (
                                        <View className="flex-col items-center justify-center flex-1">
                                            <Image
                                                source={
                                                    theme == 'light' ? frameLightPic : frameDarkPic
                                                }
                                                style={{
                                                    width: 200,
                                                    height: 200,
                                                }}
                                                contentFit="contain"
                                            />
                                            <Text className="text-[16px] font-medium text-center text-[--color-text]">
                                                {t('colisting_list_text_nodata')}
                                            </Text>
                                        </View>
                                    )}
                                </Text>
                            </View>
                        }
                        // refreshing={isLoading}
                        // onRefresh={handleInitAndReload} // 下拉刷新
                    />
                </View>
            </View>
        )
    },
)

// RWA合约列表组件
const RWAContractsListComponents = React.memo(
    ({
        searchText,
        isPollingEnabled,
        sortParams,
        activeIndex,
        onSortChange,
        onCloseDialog,
        theme,
    }) => {
        const [contractList, setContractList] = useState(null)
        const [isLoading, setIsLoading] = useState(false)
        const [isInitialized, setIsInitialized] = useState(false) // 是否已初始化
        const dispatch = useDispatch()
        const { t } = useTranslation()
        const toast = useToast()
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
                    coType: 1, // RWA合约
                }

                if (searchText) params.search = searchText
                if (rank) params.rank = rank
                if (sortedBy) params.sorted_by = sortedBy
                const res = await getStockContractProducts(params)
                // 接口可能返回非数组的 list（null/object 等），兜底成数组避免 map/forEach 直接报错
                const list = Array.isArray(res?.data?.list) ? res.data.list : []
                const count = res?.data?.count ?? 0
                if (count !== 0) {
                    const modifiedData = list.map((item) => {
                        return {
                            ...item,
                            symbol: item.symbol + '.M-USD',
                        }
                    })

                    if (!isPolling) {
                        // 处理非轮询情况下的数据
                        setContractList(modifiedData)
                    } else {
                        setContractList((prevList) => {
                            const updateMap = new Map()
                            modifiedData.forEach((item) => {
                                updateMap.set(item.id, {
                                    price: item.price,
                                    upDownsScope: item.upDownsScope,
                                })
                            })
                            // 只更新存在的项目，保持本地状态
                            return prevList.map((item) => {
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

                    dispatch(setContractListStore(list))
                } else if (!isPolling) {
                    setContractList([])
                }
            } catch (e) {
                console.warn('获取RWA合约数据失败:', e)
            } finally {
                setIsInitialized(true)
                setIsLoading(false)
            }
        }

        const debouncedFetchData = useDebounce(fetchData, 300)

        useEffect(() => {
            setIsInitialized(false) // 重置初始化状态
            if (searchText) {
                debouncedFetchData({ searchText, ...sortParams })
            } else {
                fetchData(sortParams)
            }
        }, [searchText, sortParams])

        // 轮询
        useEffect(() => {
            let intervalId = null

            if (isPollingEnabled && isInitialized) {
                // 设置定时器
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
                    console.log('RWA清除定时器')
                    clearInterval(intervalId)
                }
            }
        }, [searchText, sortParams, isPollingEnabled, isInitialized])

        const handleSelectContract = useCallback(
            async (symbol) => {
                dispatch(setContractSelected(symbol))
                try {
                    const res = await getStockContractDetailBySymbol(symbol)
                    dispatch(setCurrentContract({ ...res.data }))
                } catch (error) {
                    console.warn('获取合约详情失败:', error)
                } finally {
                    onCloseDialog?.()
                }
            },
            [dispatch, onCloseDialog],
        )

        const handleAddFavoriteOrCancel = (item) => {
            // 防止短时间重复点击导致重复请求/重复乐观更新
            if (!canClickGuard()) return null
            const itemId = item.id
            const symbol = item.symbol.replace('.M-USD', '')
            const newFavoriteStatus = !item.is_favorite // 切换收藏状态
            setContractList((prevList) =>
                prevList.map((contract) =>
                    contract.id === itemId
                        ? { ...contract, is_favorite: newFavoriteStatus }
                        : contract,
                ),
            )

            if (item.is_favorite) {
                // 取消收藏
                favoriteDelete({
                    symbol: symbol,
                    type: 2,
                })
                    .then((res) => {
                        toast.show({
                            message: t('stonks_remove_favorite'),
                            type: 'success',
                            duration: 2000,
                            position: 'top',
                            offset: -80,
                        })
                    })
                    .catch((err) => {
                        console.warn('取消收藏失败:', err)
                    })
            } else {
                // 添加收藏
                favoriteAdd({
                    symbol: symbol,
                    type: 2,
                })
                    .then((res) => {
                        toast.show({
                            message: t('stonks_add_favorite'),
                            type: 'success',
                            duration: 2000,
                            position: 'top',
                            offset: -80,
                        })
                    })
                    .catch((err) => {
                        console.warn('添加收藏失败:', err)
                    })
            }
        }

        return (
            <View className="flex-1">
                <HeaderComponents onSortChange={onSortChange} activeIndex={activeIndex} />
                <View style={{ height: '88%' }}>
                    <BottomSheetFlatList
                        data={contractList}
                        showsVerticalScrollIndicator={false}
                        keyExtractor={(item) => item.id.toString()}
                        contentContainerStyle={{ paddingBottom: 10 }}
                        renderItem={({ item }) => (
                            <View className="flex-row items-center">
                                <TouchableOpacity
                                    hitSlop={20}
                                    onPress={() => handleAddFavoriteOrCancel(item)}
                                >
                                    <FavoriteIcon
                                        borderColor={item.is_favorite ? '#FEAE2B' : '#afafaf'}
                                        fillColor={item.is_favorite ? '#FEAE2B' : '#fff'}
                                        size={22}
                                    />
                                </TouchableOpacity>
                                <TouchableOpacity
                                    onPress={() =>
                                        handleSelectContract(
                                            String(item.symbol).replace('.M-USD', ''),
                                        )
                                    }
                                    className={`py-2.5 px-2 flex-1 flex-row items-center justify-between`}
                                >
                                    <Text className="text-[14px] font-[600] text-[--color-text]">
                                        {item.symbol}
                                    </Text>

                                    <View className="flex flex-col items-end">
                                        <Text className="text-[14px] font-[600] text-[--color-text]">
                                            {'$' + truncateDecimalTrimZero(item.price, 2)}
                                        </Text>
                                        <Text
                                            className={
                                                item.upDownsScope > 0
                                                    ? 'text-[--color-text-up] text-[14px] font-[400]'
                                                    : 'text-[--color-text-down] text-[14px] font-[400]'
                                            }
                                        >
                                            {item.upDownsScope + '%'}
                                        </Text>
                                    </View>
                                </TouchableOpacity>
                            </View>
                            // truncateDecimalTrimZero
                        )}
                        ListEmptyComponent={
                            <View className="items-center justify-center flex-1 py-10">
                                <Text className="text-[--color-text-subtle]">
                                    {isLoading || contractList == null ? (
                                        <ActivityIndicator size="small" color="#999" />
                                    ) : (
                                        <View className="flex-col items-center justify-center flex-1">
                                            <Image
                                                source={
                                                    theme == 'light' ? frameLightPic : frameDarkPic
                                                }
                                                style={{
                                                    width: 200,
                                                    height: 200,
                                                }}
                                                contentFit="contain"
                                            />
                                            <Text className="text-[16px] font-medium text-center text-[--color-text]">
                                                {t('colisting_list_text_nodata')}
                                            </Text>
                                        </View>
                                    )}
                                </Text>
                            </View>
                        }
                    />
                </View>
            </View>
        )
    },
)

// 港股合约组件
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
                        // 处理非轮询情况下的数据
                        setContractList(list)
                    } else {
                        setContractList((prevList) => {
                            const updateMap = new Map()
                            list.forEach((item) => {
                                updateMap.set(item.id, {
                                    price: item.price,
                                    upDownsScope: item.upDownsScope,
                                })
                            })
                            // 只更新存在的项目，保持本地状态
                            return prevList.map((item) => {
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

        // 监听搜索文本变化
        useEffect(() => {
            setIsInitialized(false)
            if (searchText) {
                debouncedFetchData({ searchText, ...sortParams })
            } else {
                fetchData(sortParams)
            }
        }, [searchText, sortParams])

        // 轮询
        useEffect(() => {
            let intervalId = null

            if (isPollingEnabled && isInitialized) {
                // 设置定时器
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
                    console.log('港股清除定时器')
                    clearInterval(intervalId)
                }
            }
        }, [searchText, sortParams, isPollingEnabled, isInitialized])

        const handleAddFavoriteOrCancel = (item) => {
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
                // 取消收藏
                favoriteDelete({
                    symbol: symbol,
                    type: 2,
                })
                    .then((res) => {
                        toast.show({
                            message: t('stonks_remove_favorite'),
                            type: 'success',
                            duration: 2000,
                            position: 'top',
                            offset: -80,
                        })
                    })
                    .catch((err) => {
                        console.warn('取消收藏失败:', err)
                    })
            } else {
                // 添加收藏
                favoriteAdd({
                    symbol: symbol,
                    type: 2,
                })
                    .then((res) => {
                        toast.show({
                            message: t('stonks_add_favorite'),
                            type: 'success',
                            duration: 2000,
                            position: 'top',
                            offset: -80,
                        })
                    })
                    .catch((err) => {
                        console.warn('添加收藏失败:', err)
                    })
            }
        }

        const handleSelectContract = useCallback(
            async (symbol) => {
                dispatch(setContractSelected(symbol))
                try {
                    const res = await getStockContractDetailBySymbol(symbol)
                    dispatch(setCurrentContract({ ...res.data }))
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
                    <BottomSheetFlatList
                        data={contractList}
                        showsVerticalScrollIndicator={false}
                        keyExtractor={(item) => item.id.toString()}
                        contentContainerStyle={{ paddingBottom: 10 }}
                        renderItem={({ item }) => (
                            <View className="flex-row items-center">
                                <TouchableOpacity
                                    hitSlop={20}
                                    onPress={() => handleAddFavoriteOrCancel(item)}
                                >
                                    {item.is_favorite ? (
                                        // 收藏图标
                                        <Text className="iconfont text-[--color-text-warning] text-[22px]">
                                            &#xe604;
                                        </Text>
                                    ) : (
                                        // 未收藏图标
                                        <Text className="iconfont text-[--color-text] text-[22px]">
                                            &#xe603;
                                        </Text>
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
                                <Text className="text-[--color-text-subtle]">
                                    {isLoading ? (
                                        <ActivityIndicator size="small" color="#999" />
                                    ) : (
                                        <View className="flex-col items-center justify-center flex-1">
                                            <Image
                                                source={
                                                    theme == 'light' ? frameLightPic : frameDarkPic
                                                }
                                                style={{
                                                    width: 200,
                                                    height: 200,
                                                }}
                                                contentFit="contain"
                                            />
                                            <Text className="text-[16px] font-medium text-center text-[--color-text]">
                                                {t('colisting_list_text_nodata')}
                                            </Text>
                                        </View>
                                    )}
                                </Text>
                            </View>
                        }
                    />
                </View>
            </View>
        )
    },
)

// 加密货币组件
const CryptoCurrencyListComponents = React.memo(
    ({
        searchText,
        isPollingEnabled,
        sortParams,
        activeIndex,
        onSortChange,
        onCloseDialog,
        theme,
    }) => {
        const [contractList, setContractList] = useState(null)
        const [isLoading, setIsLoading] = useState(false)
        const [isInitialized, setIsInitialized] = useState(false) // 是否已初始化
        const { t } = useTranslation()
        const toast = useToast()
        const dispatch = useDispatch()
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
                        // 处理非轮询情况下的数据
                        setContractList(list)
                    } else {
                        setContractList((prevList) => {
                            const updateMap = new Map()
                            list.forEach((item) => {
                                updateMap.set(item.id, {
                                    price: item.price,
                                    upDownsScope: item.upDownsScope,
                                })
                            })
                            // 只更新存在的项目，保持本地状态
                            return prevList.map((item) => {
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

        // 轮询
        useEffect(() => {
            let intervalId = null

            if (isPollingEnabled && isInitialized) {
                // 设置定时器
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
                    console.log('加密货币清除定时器')
                    clearInterval(intervalId)
                }
            }
        }, [searchText, sortParams, isPollingEnabled, isInitialized])

        const handleAddFavoriteOrCancel = (item) => {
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
                // 取消收藏
                favoriteDelete({
                    symbol: symbol,
                    type: 3,
                })
                    .then((res) => {
                        toast.show({
                            message: t('stonks_remove_favorite'),
                            type: 'success',
                            duration: 2000,
                            position: 'top',
                            offset: -80,
                        })
                    })
                    .catch((err) => {
                        console.warn('取消收藏失败:', err)
                    })
            } else {
                // 添加收藏
                favoriteAdd({
                    symbol: symbol,
                    type: 3,
                })
                    .then((res) => {
                        toast.show({
                            message: t('stonks_add_favorite'),
                            type: 'success',
                            duration: 2000,
                            position: 'top',
                            offset: -80,
                        })
                    })
                    .catch((err) => {
                        console.warn('添加收藏失败:', err)
                    })
            }
        }

        const handleSelectContract = useCallback(
            async (symbol) => {
                dispatch(setContractSelected(symbol))
                try {
                    const res = await getStockContractDetailBySymbol(symbol)
                    dispatch(setCurrentContract({ ...res.data }))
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
                    <BottomSheetFlatList
                        data={contractList}
                        showsVerticalScrollIndicator={false}
                        keyExtractor={(item) => item.id.toString()}
                        contentContainerStyle={{ paddingBottom: 10 }}
                        renderItem={({ item }) => (
                            <View className="flex-row items-center">
                                <TouchableOpacity
                                    hitSlop={20}
                                    onPress={() => handleAddFavoriteOrCancel(item)}
                                >
                                    <FavoriteIcon
                                        borderColor={item.is_favorite ? '#FEAE2B' : '#afafaf'}
                                        fillColor={item.is_favorite ? '#FEAE2B' : '#fff'}
                                        size={22}
                                    />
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
                                            value:
                                                '$' +
                                                truncateDecimalTrimZero(
                                                    item.price,
                                                    item.pricePrecision,
                                                ),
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
                                <Text className="text-[--color-text-subtle]">
                                    {isLoading || contractList == null ? (
                                        <ActivityIndicator size="small" color="#999" />
                                    ) : (
                                        <View className="flex-col items-center justify-center flex-1">
                                            <Image
                                                source={
                                                    theme == 'light' ? frameLightPic : frameDarkPic
                                                }
                                                style={{
                                                    width: 200,
                                                    height: 200,
                                                }}
                                                contentFit="contain"
                                            />
                                            <Text className="text-[16px] font-medium text-center text-[--color-text]">
                                                {t('colisting_list_text_nodata')}
                                            </Text>
                                        </View>
                                    )}
                                </Text>
                            </View>
                        }
                    />
                </View>
            </View>
        )
    },
)

// --- REGION-RWA-FILTER begin（新增 Tab：RWA 看板数据 getRwaData）---
const RwaMarketBoardListComponents = React.memo(
    ({
        searchText,
        isPollingEnabled,
        sortParams,
        activeIndex,
        onSortChange,
        onCloseDialog,
        theme,
        hideRwaForRegion = false,
    }) => {
        const [contractList, setContractList] = useState(null)
        const [isLoading, setIsLoading] = useState(false)
        const [isInitialized, setIsInitialized] = useState(false)

        const dispatch = useDispatch()
        const { t } = useTranslation()
        const toast = useToast()

        // 防重复点击：2s 内不允许再次触发收藏/取消收藏
        const canClickGuard = useRef(canClick()).current

        const normalizeNumber = (v, fallback = 0) => {
            const n = Number(v)
            return Number.isFinite(n) ? n : fallback
        }

        const fetchData = async ({
            searchText = '',
            rank = '',
            sortedBy = '',
            isPolling = false,
        } = {}) => {
            if (hideRwaForRegion) {
                if (!isPolling) {
                    setContractList([])
                    setIsInitialized(true)
                    setIsLoading(false)
                }
                return
            }

            if (!isPolling) setIsLoading(true)
            if (isPolling && (!isInitialized || isLoading)) return
            if (!isPolling && isLoading) return

            try {
                const rwaRes = await getRwaData({})
                const rawList = Array.isArray(rwaRes?.data?.list) ? rwaRes.data.list : []

                // store raw list（用于“调保证金”通过 symbol 反查）
                dispatch(setContractListStore(rawList))

                const kw = searchText.trim().toLowerCase()
                const filtered = kw
                    ? rawList.filter((item) => {
                          const symbol = String(item?.symbol ?? '').toLowerCase()
                          const name = String(item?.name ?? '').toLowerCase()
                          const nameZh = String(item?.nameZh ?? '').toLowerCase()
                          return symbol.includes(kw) || name.includes(kw) || nameZh.includes(kw)
                      })
                    : rawList

                let displayList = filtered.map((item) => {
                    const baseSymbol = String(item?.symbol ?? '')
                    const displaySymbol = baseSymbol.includes('.M')
                        ? baseSymbol
                        : baseSymbol
                          ? `${baseSymbol}.M`
                          : baseSymbol

                    const scope =
                        item?.upDownsScope ??
                        item?.todaysChangePerc ??
                        item?.change_prec ??
                        item?.changePct ??
                        0

                    const price = item?.price ?? item?.lastPrice ?? item?.priceText ?? 0
                    const pricePrecision = item?.pricePrecision ?? item?.price_prec ?? 2

                    return {
                        ...item,
                        id: item?.id ?? baseSymbol,
                        symbol: displaySymbol,
                        upDownsScope: normalizeNumber(scope, 0),
                        price: normalizeNumber(price, 0),
                        pricePrecision: normalizeNumber(pricePrecision, 2),
                        is_favorite: item?.is_favorite ?? 0,
                    }
                })

                if (sortedBy === 'upDownsScope') {
                    const order = rank === 'asc' ? 1 : -1
                    displayList = [...displayList].sort((a, b) => {
                        return (a.upDownsScope - b.upDownsScope) * order
                    })
                }

                setContractList(displayList)
            } catch (e) {
                console.warn('获取 RWA 看板数据失败:', e)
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
                fetchData({ ...sortParams })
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
                if (intervalId) clearInterval(intervalId)
            }
        }, [searchText, sortParams, isPollingEnabled, isInitialized])

        const handleAddFavoriteOrCancel = (item) => {
            if (!canClickGuard()) return null

            const itemId = item.id
            const symbol = String(item.symbol ?? '').replace('.M-USD', '')
            const newFavoriteStatus = !item.is_favorite

            setContractList((prevList) =>
                (prevList ?? []).map((contract) =>
                    contract.id === itemId
                        ? { ...contract, is_favorite: newFavoriteStatus }
                        : contract,
                ),
            )

            const apiPromise = item.is_favorite
                ? favoriteDelete({ symbol, type: 2 })
                : favoriteAdd({ symbol, type: 2 })

            apiPromise
                .then(() => {
                    toast.show({
                        message: item.is_favorite
                            ? t('stonks_remove_favorite')
                            : t('stonks_add_favorite'),
                        type: 'success',
                        duration: 2000,
                        position: 'top',
                        offset: -80,
                    })
                })
                .catch((err) => {
                    console.warn('RWA 看板收藏失败:', err)
                })
        }

        const handleSelectContract = useCallback(
            async (symbol) => {
                const selected = String(symbol ?? '')
                dispatch(setContractSelected(selected))
                try {
                    const res = await getStockContractDetailBySymbol(selected)
                    dispatch(setCurrentContract({ ...res.data }))
                } catch (error) {
                    console.warn('获取合约详情失败:', error)
                } finally {
                    onCloseDialog?.()
                }
            },
            [dispatch, onCloseDialog],
        )

        return (
            <View className="flex-1">
                <HeaderComponents onSortChange={onSortChange} activeIndex={activeIndex} />
                <View style={{ height: '88%' }}>
                    <BottomSheetFlatList
                        data={contractList}
                        showsVerticalScrollIndicator={false}
                        keyExtractor={(item) => String(item.id ?? item.symbol)}
                        contentContainerStyle={{ paddingBottom: 10 }}
                        renderItem={({ item }) => (
                            <View className="flex-row items-center">
                                <TouchableOpacity
                                    hitSlop={20}
                                    // onPress={() => handleAddFavoriteOrCancel(item)}
                                >
                                    {/* [REGION-RWA-FILTER] RWA 看板：收藏入口显示 Blurred3DBadge */}
                                    {/* <Blurred3DBadge
                                        src={item.icon}
                                        symbol={item.symbol}
                                        containerSize={28}
                                        size={20}
                                    /> */}
                                </TouchableOpacity>
                                <TouchableOpacity
                                    // onPress={() =>
                                    //     handleSelectContract(
                                    //         String(item.symbol ?? '').replace('.M-USD', ''),
                                    //     )
                                    // }
                                    className="py-2.5 px-2 flex-1 flex-row items-center justify-between"
                                >
                                    <Text className="text-[14px] font-[600] text-[--color-text]">
                                        {item.symbol}
                                    </Text>
                                    <View className="flex flex-col items-end">
                                        <Text className="text-[14px] font-[600] text-[--color-text]">
                                            {'$' +
                                                truncateDecimalTrimZero(
                                                    item.price,
                                                    item.pricePrecision,
                                                )}
                                        </Text>
                                        <Text
                                            className={
                                                item.upDownsScope > 0
                                                    ? 'text-[--color-text-up] text-[14px] font-[400]'
                                                    : 'text-[--color-text-down] text-[14px] font-[400]'
                                            }
                                        >
                                            {truncateDecimalTrimZero(item.upDownsScope, 2) + '%'}
                                        </Text>
                                    </View>
                                </TouchableOpacity>
                            </View>
                        )}
                        ListEmptyComponent={
                            <View className="items-center justify-center flex-1 py-10">
                                <Text className="text-[--color-text-subtle]">
                                    {isLoading || contractList == null ? (
                                        <ActivityIndicator size="small" color="#999" />
                                    ) : (
                                        <View className="flex-col items-center justify-center flex-1">
                                            <Image
                                                source={
                                                    theme == 'light' ? frameLightPic : frameDarkPic
                                                }
                                                style={{ width: 200, height: 200 }}
                                                contentFit="contain"
                                            />
                                            <Text className="text-[16px] font-medium text-center text-[--color-text]">
                                                {t('colisting_list_text_nodata')}
                                            </Text>
                                        </View>
                                    )}
                                </Text>
                            </View>
                        }
                    />
                </View>
            </View>
        )
    },
)
// --- REGION-RWA-FILTER end（新增 Tab：RWA 看板数据 getRwaData）---

const ContractDialog = forwardRef((props, ref) => {
    const activeTab = useSelector((state) => state.user.contractHeaderActiveTab) || 0
    // [REGION-RWA-FILTER] 与行情/榜单共用 appFlags.regionCountryCode
    const regionCountryCode = useSelector((state) => state.appFlags.regionCountryCode)
    const hideRwaForRegion = shouldHideRwaMarketCategoriesForRegion(regionCountryCode)

    const dispatch = useDispatch()
    //搜索合约列表
    const [searchContract, setSearchContract] = useState('')
    const [isShow, setIsShow] = useState(-1)
    // const [activeTab, setActiveTab] = useState(0)
    const [isPollingEnabled, setIsPollingEnabled] = useState(false)
    const theme = useSelector((state) => state.user.theme)
    const [tabSortStates, setTabSortStates] = useState({
        // [自选三列] 收藏：coType 1=RWA合约 3=币币 0=RWA看板占位（空列表）
        0: { coType: 1, activeIndex: 0 },
        1: { sortParams: {}, activeIndex: 0 }, // RWA合约
        // 2: { sortParams: {}, activeIndex: 0 }, // 港股合约
        3: { sortParams: {}, activeIndex: 0 }, // 加密货币
        // [REGION-RWA-FILTER] 4=RWA 看板数据（getRwaData）
        4: { sortParams: {}, activeIndex: 0 },
    })
    const insets = useSafeAreaInsets()

    const handleSearchChange = useCallback((text) => {
        setSearchContract(text)
    }, [])

    useEffect(() => {
        if (isShow === 0) {
            setIsPollingEnabled(true)
        } else {
            setIsPollingEnabled(false)
        }
    }, [isShow])

    // [REGION-RWA-FILTER] 当前在 RWA 合约 Tab 时切到美国等地区，改到币币合约 Tab
    useEffect(() => {
        if (!hideRwaForRegion || activeTab !== 1) return
        dispatch(setContractHeaderActiveTab(2))
    }, [hideRwaForRegion, activeTab, dispatch])

    // [REGION-RWA-FILTER] 自选：隐藏 RWA 时仅币币一列，收藏子状态归一（含曾选第三列 RWA 占位 coType 0）
    useEffect(() => {
        if (!hideRwaForRegion) return
        setTabSortStates((prev) => {
            const row = prev[0]
            if (row.coType === 1 || row.coType === FAVORITE_SUBTAB_RWA_BOARD) {
                return { ...prev, 0: { coType: 3, activeIndex: 0 } }
            }
            if (row.coType === 3 && row.activeIndex !== 0) {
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
    }, [])

    // [REGION-RWA-FILTER] hideRwaForRegion 为 true 时不渲染 RWA 合约 Tab（key: contract_tab_rwa_futures）
    const tabs = useMemo(() => {
        const tabDefinitions = [
            {
                key: 'contract_tab_favorites',
                title: t('swaptrade_market_item_favorites'),
                component: () =>
                    isShow === 0 ? (
                        <FavoritesListComponents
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
                        <RWAContractsListComponents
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
                        <CryptoCurrencyListComponents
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
                // [REGION-RWA-FILTER] 新增 Tab：RWA 看板数据 getRwaData
                key: 'contract_tab_rwa_market_board',
                title: t('market_category_rwa'),
                component: () =>
                    isShow === 0 ? (
                        <RwaMarketBoardListComponents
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
        // 根据ip限制，动态隐藏 RWA 相关 Tab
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
        theme,
        isShow,
        hideRwaForRegion,
    ])

    const contractDialogVisibleTabIndex = useMemo(
        () => contractDialogReduxTabToVisibleIndex(activeTab, hideRwaForRegion),
        [activeTab, hideRwaForRegion],
    )

    const snapPoints = useMemo(() => ['90%'], [])

    const renderBackdrop = useCallback(
        (props) => (
            <BottomSheetBackdrop
                {...props}
                style={{ backgroundColor: 'rgba(80, 80, 80, 0.8)' }}
                disappearsOnIndex={-1}
                appearsOnIndex={0}
                pressBehavior={'close'}
                opacity={0.3}
            />
        ),
        [],
    )

    return (
        <BottomSheetModal
            ref={ref}
            snapPoints={snapPoints}
            // index={-1}
            onChange={setIsShow}
            handleIndicatorStyle={{ backgroundColor: jsTheme[theme].colorText }}
            backdropComponent={renderBackdrop}
            enablePanDownToClose={true}
            enableContentPanningGesture={false}
            enableDynamicSizing={false} //禁用动态尺寸
            backgroundStyle={{
                backgroundColor: jsTheme[theme].bgColor,
                borderRadius: 25,
            }}
        >
            <View className="flex-1 " style={{ paddingBottom: insets.bottom }}>
                {/* 不要头部 */}
                {/* <View className="px-3 pb-3 border-b border-[--color-background-primary100]">
                    <SettingRow
                        leftContent={{
                            // [REGION-RWA-FILTER] 美国等地区不展示 RWA 文案
                            value: hideRwaForRegion
                                ? t('trade_chart_function_filter_options_futures')
                                : 'RWA' + t('trade_chart_function_filter_options_futures'),
                            size: 'lg',
                            weight: 'bold',
                        }}
                        rightContent={{
                            icon: (
                                <Pressable onPress={() => handleCloseDialog()}>
                                    <Icon size={22} color="--color-text" icon="&#xe63e;" />
                                </Pressable>
                            ),
                        }}
                    />
                </View> */}
                <View className="px-3 mt-[20px] ">
                    <View className="py-2 bg-[--color-background-primary50] rounded-[8px]">
                        <Input
                            variant="outline"
                            size="md"
                            isDisabled={false}
                            isInvalid={false}
                            isReadOnly={false}
                            className="w-full border-0"
                        >
                            <Icon size={20} className="ml-4 text-[--color-text]" icon="&#xe620;" />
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
                    {/* [REGION-RWA-FILTER] initialTab/onChange 与 Redux 的映射见 contractDialogReduxTabToVisibleIndex */}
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
