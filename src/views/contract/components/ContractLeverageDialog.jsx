import React, { useState, forwardRef } from 'react'
import { View, Text, TouchableOpacity } from 'react-native'
import StepSelector from '@/components/StepSelector'
import BottomCard from '@/components/BottomCard'
import SettingRow from '@/components/SettingRow'
import Icon from '@/components/Icon'
import { Pressable } from 'react-native'
import { useTranslation } from 'react-i18next'
import Button from '@/components/Button'
import { useSelector, useDispatch } from 'react-redux'
import { setContractUserConfig } from '@/store/slices/contractslices.js'
import { updateStockContractUserLeverage } from '@/api/contract.js'
import { useToast } from '@/hooks/useToast.jsx'
function ContractLeverageDialog(props, ref) {
    const [leverage, setLeverage] = useState(1)
    const contractLeverage = useSelector((state) => state.contract.contractUserConfig?.leverage)
    const contract = useSelector((state) => state.contract.contractUserConfig)
    const dispatch = useDispatch()
    const { t } = useTranslation()
    const toast = useToast()
    const steps = [1, 10, 20, 30, 40, 50] // 可根据需要调整杠杆倍数的选项

    const handleBottomChanges = (visible) => {
        if (visible) {
            // Handle bottom sheet open
            setLeverage(Number(contractLeverage || 1)) // 初始化杠杆倍数
        }
    }

    const leverageAdd = () => {
        // Handle leverage increase logic here
        if (leverage >= Math.max(...steps)) return
        setLeverage(leverage + 1)
    }

    const leverageReduce = () => {
        // Handle leverage decrease logic here
        if (leverage <= Math.min(...steps)) return
        setLeverage(leverage - 1)
    }

    const handleConfirm = () => {
        // 确认修改杠杆倍数
        updateStockContractUserLeverage({
            leverage: leverage,
            symbol: contract.symbol.replace('.M-USD', ''),
            marginMode: contract.marginMode,
            coType: 1,
        })
            .then((res) => {
                toast.show({
                    message: '调整成功',
                    type: 'success',
                    duration: 2000,
                    position: 'top',
                    offset: -80,
                })
                dispatch(
                    setContractUserConfig((prev) => {
                        return {
                            ...prev,
                            leverage: leverage,
                        }
                    }),
                )
                ref.current?.close()
            })
            .catch((error) => {
                toast.show({
                    message: '调整失败',
                    type: 'error',
                    duration: 2000,
                    position: 'top',
                    offset: -80,
                })
            })
    }
    return (
        <BottomCard ref={ref} snapPoints={['48%']} handleChanges={handleBottomChanges}>
            <View className="px-3">
                <SettingRow
                    leftContent={{
                        value: '调整杠杆',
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
            <View className="px-3 mt-[20px] flex-row items-center justify-between">
                <TouchableOpacity
                    className="flex items-center justify-center px-4"
                    // style={{ backgroundColor: 'red' }}
                    onPress={leverageReduce}
                >
                    <Text className="text-[--color-text-subtle] text-[24px] font-[400]">-</Text>
                </TouchableOpacity>
                <Text className="text-[--color-text-subtle] text-[14px] font-[400] mb-[9px]">
                    {leverage}X
                </Text>
                <TouchableOpacity
                    className="flex items-center justify-center px-4"
                    // style={{ backgroundColor: 'red' }}
                    onPress={leverageAdd}
                >
                    <Text className="text-[--color-text-subtle] text-[24px] font-[400]">+</Text>
                </TouchableOpacity>
            </View>
            <View className="px-3">
                <StepSelector
                    steps={steps}
                    value={leverage}
                    onValueChange={(value) => {
                        console.log('点击按钮时还是触发了', value)
                        setLeverage(value)
                    }}
                />
            </View>
            <View className="mt-[20px] px-3">
                <SettingRow
                    leftContent={{
                        value: '调整杠杆为',
                        color: 'grey',
                        size: 'sm',
                    }}
                    rightContent={{
                        value: `${leverage}X`,
                        size: 'sm',
                        weight: 'bold',
                    }}
                    className="py-1"
                />
                <SettingRow
                    leftContent={{
                        value: '当前杠杆',
                        color: 'grey',
                        size: 'sm',
                    }}
                    rightContent={{
                        value: `${contractLeverage}X`,
                        size: 'sm',
                        weight: 'bold',
                    }}
                    className="py-3"
                />
                <SettingRow
                    leftContent={{
                        value: '调整杠杆将同时影响当前仓位和挂单的杠杆',
                        color: 'grey',
                        size: 'sm',
                    }}
                    rightContent={{
                        value: '',
                        size: 'sm',
                        weight: 'bold',
                    }}
                    className="py-1"
                />
            </View>
            <View className="px-3  pt-[20px] ">
                <Button
                    title="确认"
                    type={'black'}
                    // isDisabled={!marginNumber} // 禁用
                    isRounded
                    fontColor="--bg-color"
                    onPress={() => {
                        handleConfirm()
                    }}
                ></Button>
            </View>
        </BottomCard>
    )
}

export default forwardRef(ContractLeverageDialog)
