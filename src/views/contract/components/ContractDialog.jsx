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
// 头部排序组件
const HeaderComponents = React.memo(({ onSortChange, activeIndex = 0, favorite = false }) => {
    const header = favorite
        ? [
              'RWA ' + t('trade_chart_function_filter_options_futures'),
              t('market_category_crypto_futures'),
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
        // 1 美股 2 港股 3 加密货币
        switch (index) {
            case 0:
                return 1
            case 1:
                return 3
            // case 2:
            //     return 3
            default:
                return 1
        }
    }

    const handleSort = (index) => {
        if (favorite) {
            onSortChange?.(getFavoriteParams(index), index)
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
})

// 收藏列表
const FavoritesListComponents = React.memo(
    ({ searchText, isPollingEnabled, coType, activeIndex, onSortChange, onCloseDialog, theme }) => {
        const [contractList, setContractList] = useState(null)
        const [isLoading, setIsLoading] = useState(false)
        const [isInitialized, setIsInitialized] = useState(false) // 是否已初始化
        const { t } = useTranslation()
        const dispatch = useDispatch()
        const toast = useToast()
        const fetchData = async ({ searchText = '', coType = 1, isPolling = false } = {}) => {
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
                if (res.data.count !== 0) {
                    if (!isPolling) {
                        // 处理非轮询情况下的数据
                        if (coType === 1) {
                            // 美股合约需要加上后缀
                            const modifiedData = res.data.list.map((item) => {
                                return {
                                    ...item,
                                    symbol: item.symbol + '.M-USD',
                                }
                            })
                            setContractList(modifiedData)
                        } else {
                            setContractList(res.data.list)
                        }
                    } else {
                        // TODO: 轮询时
                        setContractList((prevList) => {
                            const updateMap = new Map()
                            res.data.list.forEach((item) => {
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

            if (isPollingEnabled && isInitialized) {
                // 设置定时器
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
        }, [isPollingEnabled, isInitialized])

        const handleInitAndReload = useCallback(() => {
            if (searchText) {
                debouncedFetchData({ searchText, coType })
            } else {
                fetchData({ coType })
            }
        }, [searchText, coType])

        const handleCanlcelFavorite = useCallback(
            (item) => {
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
            [coType],
        )

        const handleSelectContract = useCallback(
            async (symbol) => {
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
            [dispatch, coType, onCloseDialog],
        )

        return (
            <View>
                <HeaderComponents
                    onSortChange={onSortChange}
                    activeIndex={activeIndex}
                    favorite={true}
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
                if (res.data.count !== 0) {
                    const modifiedData = res.data.list.map((item) => {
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

                    dispatch(setContractListStore(res.data.list))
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
                            message: '取消收藏',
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
                            message: '添加收藏地址',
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
                if (res.data.count !== 0) {
                    if (!isPolling) {
                        // 处理非轮询情况下的数据
                        setContractList(res.data.list)
                    } else {
                        setContractList((prevList) => {
                            const updateMap = new Map()
                            res.data.list.forEach((item) => {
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
                            message: t('trade_tutorials_tooltips_remove_from_favorites'),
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
                            message: t('swaptrade_token_detail_dialog_title_add_address'),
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
                if (res.data.count !== 0) {
                    if (!isPolling) {
                        // 处理非轮询情况下的数据
                        setContractList(res.data.list)
                    } else {
                        setContractList((prevList) => {
                            const updateMap = new Map()
                            res.data.list.forEach((item) => {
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
                            message: '取消收藏',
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
                            message: '添加收藏地址',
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
                    />
                </View>
            </View>
        )
    },
)

const ContractDialog = forwardRef((props, ref) => {
    const activeTab = useSelector((state) => state.user.contractHeaderActiveTab) || 0

    const dispatch = useDispatch()
    //搜索合约列表
    const [searchContract, setSearchContract] = useState('')
    const [isShow, setIsShow] = useState(-1)
    // const [activeTab, setActiveTab] = useState(0)
    const [isPollingEnabled, setIsPollingEnabled] = useState(false)
    const theme = useSelector((state) => state.user.theme)
    const [tabSortStates, setTabSortStates] = useState({
        0: { coType: 1, activeIndex: 0 }, // 收藏 cotype 1 RWA合约  2 港股  3 加密货币
        1: { sortParams: {}, activeIndex: 0 }, // RWA合约
        // 2: { sortParams: {}, activeIndex: 0 }, // 港股合约
        3: { sortParams: {}, activeIndex: 0 }, // 加密货币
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

    const tabs = useMemo(
        () => [
            {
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
                        />
                    ) : null,
            },
            {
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
            // {
            //     title: t('stonks_hk_stock_contract'),
            //     component: () => (
            //         <HKStockContractsListComponents
            //             searchText={searchContract}
            //             isPollingEnabled={isPollingEnabled && activeTab === 2}
            //             sortParams={tabSortStates[2].sortParams}
            //             activeIndex={tabSortStates[2].activeIndex}
            //             onCloseDialog={handleCloseDialog}
            //             onSortChange={createSortChangeHandler(2)}
            //             theme={theme}
            //         />
            //     ),
            // },
            {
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
        ],
        [
            searchContract,
            isPollingEnabled,
            activeTab,
            tabSortStates,
            createSortChangeHandler,
            theme,
        ],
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
                <View className="px-3 pb-3 border-b border-[--color-background-primary100]">
                    <SettingRow
                        leftContent={{
                            value: 'RWA' + t('trade_chart_function_filter_options_futures'),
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
                </View>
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
                    <TabView
                        tabs={tabs}
                        border="partial"
                        independent={true}
                        initialTab={activeTab}
                        textSize="sm"
                        onChange={(index) => {
                            console.log('index', index)

                            dispatch(setContractHeaderActiveTab(index))
                        }}
                    />
                </View>
            </View>
        </BottomSheetModal>
    )
})

export default ContractDialog
