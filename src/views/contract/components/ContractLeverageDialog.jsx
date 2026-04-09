import React, { useState, forwardRef, useEffect } from 'react'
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
import { scale, verticalScale } from '@/utils/size-matters'
function ContractLeverageDialog(props, ref) {
    const [leverage, setLeverage] = useState(1)
    const contractLeverage = useSelector((state) => state.contract.contractUserConfig?.leverage)
    const contract = useSelector((state) => state.contract.contractUserConfig)
    const currentContract = useSelector((state) => state.contract.currentContract)
    const dispatch = useDispatch()
    const { t } = useTranslation()
    const toast = useToast()
    const steps = [1, 10, 20, 30, 40, 50] // 可根据需要调整杠杆倍数的选项
    const [marks, setMarks] = useState([])

    const handleBottomChanges = (visible) => {
        if (visible) {
            // Handle bottom sheet open
            setLeverage(Number(contractLeverage || 1)) // 初始化杠杆倍数
        }
    }

    const leverageAdd = () => {
        // Handle leverage increase logic here
        if (leverage >= Math.max(...marks)) return
        setLeverage(leverage + 1)
    }

    const leverageReduce = () => {
        // Handle leverage decrease logic here
        if (leverage <= Math.min(...marks)) return
        setLeverage(leverage - 1)
    }

    const handleConfirm = () => {
        // 确认修改杠杆倍数
        updateStockContractUserLeverage({
            leverage: leverage,
            symbol: currentContract?.symbol,
            marginMode: contract.marginMode,
            coType: currentContract?.type,
        })
            .then((res) => {
                toast.show({
                    message: '调整成功',
                    // type: 'success',
                    // duration: 2000,
                    // position: 'top',
                    // offset: -80,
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
                    // type: 'error',
                    // duration: 2000,
                    // position: 'top',
                    // offset: -80,
                })
            })
    }

    useEffect(() => {
        // 设置默认值
        let minLeverage = 5
        let maxLeverage = 100

        // 从详情信息中解析杠杆类型
        if (currentContract?.leverTypes) {
            const levels = currentContract.leverTypes.split(',').map(Number)
            minLeverage = Math.min(...levels)
            maxLeverage = Math.max(...levels)
        }

        // 生成标记点数组
        let newMarks = []
        const range = maxLeverage - minLeverage

        if (minLeverage === 1 && maxLeverage === 5) {
            // 1,5 → 1,2,3,4,5
            for (let i = minLeverage; i <= maxLeverage; i++) {
                newMarks.push(i)
            }
        } else if (minLeverage === 1 && maxLeverage === 50) {
            // 1,50 → 1,10,20,30,40,50
            newMarks = [1, 10, 20, 30, 40, 50]
        } else if (minLeverage === 1 && maxLeverage === 75) {
            // 1,75 → 1,15,30,45,60,75
            newMarks = [1, 15, 30, 45, 60, 75]
        } else if (minLeverage === 1 && maxLeverage === 100) {
            // 1,100 → 1,25,50,75,100
            newMarks = [1, 25, 50, 75, 100]
        } else if (minLeverage === 1 && maxLeverage === 125) {
            // 1,125 → 1,25,50,75,100,125
            newMarks = [1, 25, 50, 75, 100, 125]
        } else if (range <= 10) {
            // 对于小范围，直接显示所有整数点
            for (let i = minLeverage; i <= maxLeverage; i++) {
                newMarks.push(i)
            }
        } else {
            // 分段点为minLeverage、所有5的倍数、maxLeverage
            newMarks.push(minLeverage)
            for (let i = 5; i < maxLeverage; i += 5) {
                if (i > minLeverage) {
                    newMarks.push(i)
                }
            }
            if (newMarks[newMarks.length - 1] !== maxLeverage) {
                newMarks.push(maxLeverage)
            }
        }

        // 确保最小值和最大值一定包含在标记点中
        if (!newMarks.includes(minLeverage)) {
            newMarks.unshift(minLeverage)
        }
        if (!newMarks.includes(maxLeverage)) {
            newMarks.push(maxLeverage)
        }

        setMarks(newMarks)
    }, [currentContract?.leverTypes])

    useEffect(() => {
        console.log('Marks updated:', marks)
    }, [marks])

    return (
        <BottomCard ref={ref} snapPoints={['48%']} handleChanges={handleBottomChanges}>
            <View className="px-3">
                <SettingRow
                    leftContent={{
                        value: t('stonks_adjust_leverage'),
                        size: 'lg',
                        weight: 'bold',
                    }}
                    rightContent={{
                        icon: (
                            <Pressable onPress={() => ref.current?.close()}>
                                <Icon size={scale(22)} color="--color-text" icon="&#xe63e;" />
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
                {/* 由于 marks 是动态生成的 所以一定要早准备好的前提下渲染 不然会出错 严重 *****  */}
                {marks.length > 0 && (
                    <StepSelector
                        steps={marks}
                        value={leverage}
                        onValueChange={setLeverage}
                        customSymbol="X"
                    />
                )}
            </View>
            <View className="mt-[20px] px-3">
                <SettingRow
                    leftContent={{
                        value: t('stonks_leverage_set_to'),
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
                        value: t('stonks_current_leverage'),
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
                        value: t('stonks_adjusting_leverage_orders'),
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
                    title={t('commonall_filter_btn_apply')}
                    type={'black'}
                    // isDisabled={!marginNumber} // 禁用
                    isRounded
                    fontColor="#000000"
                    style={{ backgroundColor: '#BCFF2F' }}
                    onPress={() => {
                        handleConfirm()
                    }}
                ></Button>
            </View>
        </BottomCard>
    )
}

export default forwardRef(ContractLeverageDialog)
