import React, { useState, useEffect, forwardRef, useCallback, useMemo } from 'react'
import BottomSheet, {
    BottomSheetBackdrop,
    BottomSheetFlatList,
} from '@gorhom/bottom-sheet';
import SettingRow from '@/components/SettingRow'
import Icon from '@/components/Icon'
import { Pressable, View, FlatList, Dimensions, TouchableOpacity } from 'react-native'
import { Input, InputField } from '@/components/ui'
import { Text } from 'react-native'
import { getStockContractProducts,favoriteAdd,favoriteDelete } from '@/api/contract.js'
import { useDispatch, useSelector } from 'react-redux'
import {
    setContractSelected,
    setCurrentContract,
    setContractListStore,

} from '@/store/slices/contractslices.js'
import useDebounce from '@/hooks/useDebounce.js'
import TabView from '@/components/TabView'
import { useToast } from '@/hooks/useToast.jsx'
// 头部排序组件
const HeaderComponents = ({ onSortChange }) => {
    const header = ['全部', '最新', '涨幅榜', '跌幅榜']
    const [activeIndex, setActiveIndex] = useState(0)

    const getSortParams = (index) => {
        switch (index) {
            case 0:
                return ''
            case 1:
                return {
                    rank: 'desc',
                    sortedBy: 'newest',
                }
            case 2:
                return {
                    rank: 'desc',
                    sortedBy: 'upDownsScope',
                }
            case 3:
                return {
                    rank: 'asc',
                    sortedBy: 'upDownsScope',
                }
            default:
                return ''
        }
    }
    const handleSort = (index) => {
        setActiveIndex(index)
        onSortChange?.(getSortParams(index))
    }

    return (
        <View className="w-full ">
            <View className="flex-row">
                {header.map((item, index) => (
                    <TouchableOpacity
                        key={index}
                        style={{ paddingHorizontal: 10, paddingVertical: 5, paddingLeft: index === 0 && 0 }}
                        hitSlop={{ top: 20, bottom: 20, left: 10, right: 10 }}
                        onPress={() => handleSort(index)}
                    >
                        <Text className={`text-[${activeIndex === index ? '--color-text' : '--color-text-subtle'}] text-[14px]`}>{item}</Text>
                    </TouchableOpacity>
                ))}
            </View>
            <View style={{ paddingBottom: 10 }}>
                <SettingRow
                    leftContent={{
                        value: '#名称',
                        size: 'sm',
                    }}
                    rightContent={{
                        value: '价格 / 涨跌榜',
                        size: 'sm',
                    }}
                />
            </View>
        </View>
    )
}

// 收藏列表
const FavoritesListComponents = ({ searchText }) => {
    const [contractList, setContractList] = useState([])
    const [isLoading, setIsLoading] = useState(false)
    const dispatch = useDispatch()

    const fetchData = async ({ searchText = '', rank = '', sortedBy = '' } = {}) => {
        if (isLoading) return
        setIsLoading(true)
        try {
            let params = {
                pageIndex: 1,
                pageSize: 200,
                favorite: 1, // 收藏列表
                coType: 0,
            }
            if (searchText) params.search = searchText
            if (rank) params.rank = rank
            if (sortedBy) params.sorted_by = sortedBy

            const res = await getStockContractProducts(params)
            if (res.data.count !== 0) {
                setContractList(res.data.list)
            } else {
                setContractList([])
            }
        } catch (e) {
            console.warn("获取收藏数据失败:", e)
        } finally {
            setIsLoading(false)
        }
    }

    const debouncedFetchData = useDebounce(fetchData, 300)

    useEffect(() => {
        if (searchText) {
            debouncedFetchData({ searchText })
        } else {
            fetchData()
        }
    }, [searchText])

    const handleSortChange = (sortParams) => {
        fetchData(sortParams)
    }

    return (
        <View>
            <HeaderComponents onSortChange={handleSortChange} />
            <View style={{ height: '85%' }}>
                <Text>收藏列表{contractList.length}</Text>
                {/* TODO: 添加收藏列表的具体渲染逻辑 */}
            </View>
        </View>
    )
}

// RWA合约列表组件
const RWAContractsListComponents = ({ searchText }) => {
    const [contractList, setContractList] = useState([])
    const [isLoading, setIsLoading] = useState(false)
    const dispatch = useDispatch()
    const toast = useToast()
    const fetchData = async ({ searchText = '', rank = '', sortedBy = '' } = {}) => {
        if (isLoading) return
        setIsLoading(true)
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
                setContractList(modifiedData)
                dispatch(setContractListStore(res.data.list))
            } else {
                setContractList([])
            }
        } catch (e) {
            console.warn("获取RWA合约数据失败:", e)
        } finally {
            setIsLoading(false)
        }
    }

    const debouncedFetchData = useDebounce(fetchData, 300)

    useEffect(() => {
        if (searchText) {
            debouncedFetchData({ searchText })
        } else {
            fetchData()
        }
    }, [searchText])

    const handleSelectContract = useCallback((symbol) => {
        dispatch(setContractSelected(symbol))
    }, [dispatch])

    const handleSortChange = (sortParams) => {
        fetchData(sortParams)
        console.log('sortParams', toast);
        
    }

        const handleAddFavoriteOrCancel = (symbol) => {
        if (isCollection) {
            favoriteDelete({
                symbol: symbol.replace('.M-USD', ''),
                type: 2,
            }).then((res) => {
                toast.show({
                    message: '取消收藏',
                    type: 'success',
                    duration: 2000,
                    position: 'top',
                    offset: -80,
                })
                setIsCollection(false)
            })
        } else {
            favoriteAdd({
                symbol: symbol.replace('.M-USD', ''),
                type: 2,
            }).then((res) => {
                toast.show({
                    message: '添加收藏地址',
                    type: 'success',
                    duration: 2000,
                    position: 'top',
                    offset: -80,
                })
                setIsCollection(true)
            })
        }
    }

    return (
        <View className="flex-1">
            <HeaderComponents onSortChange={handleSortChange} />
            <View style={{ height: '88%' }}>
                <BottomSheetFlatList
                    data={contractList}
                    showsVerticalScrollIndicator={false}
                    keyExtractor={item => item.id.toString()}
                    contentContainerStyle={{ paddingBottom: 10 }}
                    renderItem={({ item }) => (
                        <View className="flex-row items-center">
                            <TouchableOpacity onPress={() => {}}>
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
                                onPress={() => handleSelectContract(String(item.symbol).replace('.M-USD', ''))}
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
                                {isLoading ? '加载中...' : '暂无合约数据'}
                            </Text>
                        </View>
                    }
                />
            </View>
        </View>
    )
}


// 港股合约组件
const HKStockContractsListComponents = ({ searchText }) => {
    const [contractList, setContractList] = useState([])
    const [isLoading, setIsLoading] = useState(false)
    const dispatch = useDispatch()

    const fetchData = async ({ searchText = '', rank = '', sortedBy = '' } = {}) => {
        if (isLoading) return
        setIsLoading(true)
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
                setContractList(res.data.list)
            } else {
                setContractList([])
            }
        } catch (e) {
            console.warn("获取港股合约数据失败:", e)
        } finally {
            setIsLoading(false)
        }
    }

    const debouncedFetchData = useDebounce(fetchData, 300)

    useEffect(() => {
        if (searchText) {
            debouncedFetchData({ searchText })
        } else {
            fetchData()
        }
    }, [searchText])

    const handleSelectContract = useCallback((symbol) => {
        dispatch(setContractSelected(symbol))
    }, [dispatch])

    const handleSortChange = (sortParams) => {
        fetchData(sortParams)
    }

    return (
        <View>
            <HeaderComponents onSortChange={handleSortChange} />
            <View style={{ height: '88%' }}>
                <BottomSheetFlatList
                    data={contractList}
                    showsVerticalScrollIndicator={false}
                    keyExtractor={item => item.id.toString()}
                    contentContainerStyle={{ paddingBottom: 10 }}
                    renderItem={({ item }) => (
                        <Pressable
                            onPress={() => handleSelectContract(String(item.symbol))}
                            className={`py-2.5 px-2}`}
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
                        </Pressable>
                    )}
                    ListEmptyComponent={
                        <View className="items-center justify-center flex-1 py-10">
                            <Text className="text-[--color-text-subtle]">
                                {isLoading ? '加载中...' : '暂无合约数据'}
                            </Text>
                        </View>
                    }
                />
            </View>
        </View>
    )
}

// 加密货币组件
const CryptoCurrencyListComponents = ({ searchText }) => {
    const [contractList, setContractList] = useState([])
    const [isLoading, setIsLoading] = useState(false)
    const dispatch = useDispatch()

    const fetchData = async ({ searchText = '', rank = '', sortedBy = '' } = {}) => {
        if (isLoading) return
        setIsLoading(true)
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
                setContractList(res.data.list)
            } else {
                setContractList([])
            }
        } catch (e) {
            console.warn("获取加密货币数据失败:", e)
        } finally {
            setIsLoading(false)
        }
    }

    const debouncedFetchData = useDebounce(fetchData, 300)

    useEffect(() => {
        if (searchText) {
            debouncedFetchData({ searchText })
        } else {
            fetchData()
        }
    }, [searchText])

    const handleSelectContract = useCallback((symbol) => {
        dispatch(setContractSelected(symbol))
    }, [dispatch])

    const handleSortChange = (sortParams) => {
        fetchData(sortParams)
    }

    return (
        <View>
            <HeaderComponents onSortChange={handleSortChange} />
            <View style={{ height: '88%' }}>
                <BottomSheetFlatList
                    data={contractList}
                    showsVerticalScrollIndicator={false}
                    keyExtractor={item => item.id.toString()}
                    contentContainerStyle={{ paddingBottom: 10 }}
                    renderItem={({ item }) => (
                        <Pressable
                            onPress={() => handleSelectContract(String(item.symbol))}
                            className={`py-2.5 px-2}`}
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
                        </Pressable>
                    )}
                    ListEmptyComponent={
                        <View className="items-center justify-center flex-1 py-10">
                            <Text className="text-[--color-text-subtle]">
                                {isLoading ? '加载中...' : '暂无合约数据'}
                            </Text>
                        </View>
                    }
                />
            </View>
        </View>
    )
}


const ContractDialog = forwardRef((props, ref) => {

    //搜索合约列表
    const [searchContract, setSearchContract] = useState('')
    const [isShow, setIsShow] = useState(-1)
    const [activeTab, setActiveTab] = useState(1)

    const handleSearchChange = useCallback((text) => {
        setSearchContract(text)
    }, [])

    const tabs = useMemo(() => [
        { title: '收藏', component: () => <FavoritesListComponents searchText={searchContract} /> },
        { title: 'RWA合约', component: () => <RWAContractsListComponents searchText={searchContract} /> },
        { title: '港股合约', component: () => <HKStockContractsListComponents searchText={searchContract} /> },
        { title: '加密货币', component: () => <CryptoCurrencyListComponents searchText={searchContract} /> },
    ], [searchContract])

    const snapPoints = useMemo(() => ['95%'], []);

    const renderBackdrop = useCallback(
        (props) => (
            <BottomSheetBackdrop
                {...props}
                disappearsOnIndex={-1}
                appearsOnIndex={0}
                pressBehavior={'close'}
                opacity={0.3}
            />
        ),
        [],
    )

    return (
        <BottomSheet
            ref={ref}
            snapPoints={snapPoints}
            index={-1}
            onChange={setIsShow}
            backdropComponent={renderBackdrop}
            enablePanDownToClose={true}
            enableContentPanningGesture={false}
            enableDynamicSizing={false} //禁用动态尺寸
        >
            <View className="flex-1">
                <View className="px-3 pb-3 border-b border-[--color-background-primary100]">
                    <SettingRow
                        leftContent={{
                            value: 'RWA合约',
                            size: 'lg',
                            weight: 'bold',
                        }}
                        rightContent={{
                            icon: (
                                <Pressable onPress={() => ref.current?.close()}>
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
                                placeholder="按名字或代码搜索"
                                placeholderTextColor="#afafaf"
                                className="text-[--color-text-subtle-weak]"
                            />
                        </Input>
                    </View>
                </View>
                <View className="w-full px-3" style={{ flex: 1 }}>
                    <TabView tabs={tabs} border="partial" textSize="sm" onChange={setActiveTab} />
                </View>
            </View>
        </BottomSheet>
    )
})

export default ContractDialog