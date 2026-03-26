import React, { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Image, Text, View } from 'react-native'
import { BottomSheetFlatList } from '@gorhom/bottom-sheet'
import SettingRow from '@/components/SettingRow'
import useDebounce from '@/hooks/useDebounce.js'
import { useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/useToast.jsx'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import {
    favoriteDelete,
    getStockContractDetailBySymbol,
    getStockContractProducts,
} from '@/api/contract.js'
import { setContractSelected, setCurrentContract } from '@/store/slices/contractslices.js'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
import HeaderComponents from './ContractDialogHeaderComponents'
import ContractDialogContractListItem from './ContractDialogContractListItem'
import { truncateDecimalTrimZero } from '@/utils/utils.js'
import { scale, verticalScale } from '@/utils/size-matters'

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
        const { requireLogin } = useRequireLogin()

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
                                    symbol: item.symbol + '-USD',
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

        console.log('coType>>>>>>>>>>>>>>>>>', coType)

        const handleCanlcelFavorite = useCallback(
            (item) => {
                return requireLogin(
                    () => {
                        const itemId = item.id
                        const symbol = coType === 1 ? item.symbol.replace('.-USD', '') : item.symbol
                        favoriteDelete({
                            symbol: symbol,
                            type: coType === 3 ? 3 : 2, // 2: RWA合约 || 港股 3: 加密货币
                        })
                            .then((res) => {
                                toast.show({
                                    message: t('stonks_remove_favorite'),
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
                    { stack: 'ContractPage' },
                    () => {
                        onCloseDialog?.()
                        return new Promise((resolve) => setTimeout(resolve, 350))
                    },
                )
            },
            [coType, onCloseDialog, requireLogin],
        )

        const handleSelectContract = useCallback(
            async (symbol) => {
                let filterSymbol = symbol
                // console.log("symbol", symbol)
                if (coType === 1) {
                    filterSymbol = String(symbol).replace('-USD', '')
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

        const renderPageHeader = useCallback(
            (item) => {
                if (coType === 1) {
                    return (
                        <View className="flex-1 flex-row items-center justify-between">
                            <View className="flex-row items-center gap-2">
                                <Text className="text-[14px] font-[600] text-[--color-text]">
                                    {item.symbol}
                                </Text>
                                <View
                                    className="pb-[2px] pt-[1px] px-[4px]  rounded-[4px]"
                                    style={{ backgroundColor: 'rgba(254, 174, 43, 0.20)' }}
                                >
                                    <Text className="text-[#FEAE2B] text-center text-[12px] font-[400]">
                                        {t('trade_pricelist_subtab_perpetual')}
                                    </Text>
                                </View>
                            </View>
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
                        </View>
                    )
                } else if (coType === 3) {
                    return (
                        <>
                            <SettingRow
                                leftContent={{
                                    value: (
                                        <View className="flex-row items-center gap-2">
                                            <Text className="text-[14px] font-[600] text-[--color-text]">
                                                {item.symbol}
                                            </Text>
                                            <View
                                                className="pb-[2px] pt-[1px] px-[4px]  rounded-[4px]"
                                                style={{
                                                    backgroundColor: 'rgba(254, 174, 43, 0.20)',
                                                }}
                                            >
                                                <Text className="text-[#FEAE2B] text-center text-[12px] font-[400]">
                                                    {t('trade_pricelist_subtab_perpetual')}
                                                </Text>
                                            </View>
                                        </View>
                                    ),
                                    weight: 'bold',
                                }}
                                rightContent={{
                                    value:
                                        '$' +
                                        truncateDecimalTrimZero(item.price, item.pricePrecision),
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
                        </>
                    )
                } else if (coType === 2) {
                    return <Text>11111</Text>
                }
            },
            [coType],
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
                        contentContainerStyle={styles.listContent}
                        renderItem={({ item }) => (
                            <ContractDialogContractListItem
                                item={item}
                                onPressFavorite={handleCanlcelFavorite}
                                onPressItem={(clickedItem) =>
                                    handleSelectContract(String(clickedItem.symbol))
                                }
                            >
                                {renderPageHeader(item)}
                            </ContractDialogContractListItem>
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
                                                style={styles.emptyImage}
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

const styles = {
    listContent: {
        paddingBottom: verticalScale(10),
    },
    emptyImage: {
        width: scale(200),
        height: scale(200),
    },
}

export default FavoritesListComponents
