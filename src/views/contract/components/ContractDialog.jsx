import React, { useState, useEffect, forwardRef, useCallback, useRef, use } from 'react'
import BottomCard from '@/components/BottomCard'
import SettingRow from '@/components/SettingRow'
import Icon from '@/components/Icon'
import { Pressable, View } from 'react-native'
import { Input, InputField } from '@/components/ui'
import { Text } from 'react-native'
import { getStockContractProducts } from '@/api/contract.js'
import { useDispatch, useSelector } from 'react-redux'
import {
    setContractSelected,
    setCurrentContract,
    setContractListStore,
} from '@/store/slices/contractslices.js'
import { useIsFocused } from '@react-navigation/native'
import useDebounce from '@/hooks/useDebounce.js'

const ContractDialog = forwardRef((props, ref) => {
    const [contractList, setContractList] = useState([])
    const contractSelected = useSelector((state) => state.contract.contractSelected)
    //搜索合约列表
    const [searchContract, setSearchContract] = useState('')
    const [selectContractType, setSelectContractType] = useState(contractSelected || 0)
    const dispatch = useDispatch()
    const isFocused = useIsFocused()
    const fetchData = async (searchText = '') => {
        try {
            let params = {
                page: 1,
                pageSize: 200,
                favorite: 2,
                ...(searchText && { search: searchText }),
            }
            const res = await getStockContractProducts(params)
            if (res.data.count !== 0) {
                const modifiedData = res.data.list.map((item) => {
                    return {
                        ...item,
                        symbol: item.symbol + '.M-USD',
                    }
                })
                setContractList(modifiedData)
                dispatch(setContractListStore(res.data.list)) // 保存合约列表
            } else {
                setContractList([])
            }
        } catch (e) {
            // console.warn(e)
        }
    }

    const debouncedFetchData = useDebounce(fetchData, 300)

    useEffect(() => {
        if (!isFocused) return
        fetchData()
        setSelectContractType(contractSelected)
    }, [isFocused, contractSelected])

    useEffect(() => {
        debouncedFetchData(searchContract)
    }, [searchContract])

    useEffect(() => {
        if (contractList[selectContractType] && contractList.length > 0) {
            dispatch(setCurrentContract(contractList[selectContractType]))
        }
    }, [selectContractType, contractList])

    return (
        <BottomCard ref={ref} snapPoints={['90%']}>
            <View className="px-3 pb-3 border-b border-[--color-background-primary100]">
                <SettingRow
                    leftContent={{
                        value: 'STONKS100',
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
                            onChangeText={(text) => {
                                setSearchContract(text)
                            }}
                            placeholder="按名字或代码搜索"
                            placeholderTextColor="#afafaf"
                            className="text-[--color-text-subtle-weak]"
                        />
                    </Input>
                </View>
                <Text className="mt-[20px] mb-[8px] text-[--color-text] text-[12px] font-[500]">
                    选择合约种类
                </Text>
                {Array.isArray(contractList) &&
                    contractList.map((item, index) => {
                        return (
                            <Pressable
                                key={index.toString()}
                                onPress={() => {
                                    setSelectContractType(index)
                                    dispatch(setContractSelected(index))
                                    ref.current?.close()
                                }}
                                className={`py-2.5 px-2 bg-[${index === selectContractType ? '--color-background-primary50' : ''}] ${index === selectContractType ? 'rounded-[8px]' : ''}`}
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
                                    }}
                                    rightContent={{
                                        value: item.upDownsScope + '%',
                                        color: item.upDownsScope > 0 ? 'green' : 'red',
                                    }}
                                />
                            </Pressable>
                        )
                    })}
            </View>
        </BottomCard>
    )
})

export default ContractDialog
