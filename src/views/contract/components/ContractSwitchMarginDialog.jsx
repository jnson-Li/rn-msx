import React, { forwardRef, useEffect, useMemo, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import SettingRow from '@/components/SettingRow'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import { Pressable, Text, View, TouchableOpacity } from 'react-native'
import { useSelector, useDispatch } from 'react-redux'
import { setContractUserConfig } from '@/store/slices/contractslices.js'
import { updateStockContractUserMargin } from '@/api/contract.js'
import { useToast } from '@/hooks/useToast.jsx'
const ContractSwitchMarginDialog = forwardRef((props, ref) => {
    const contractUserConfig = useSelector((state) => state.contract.contractUserConfig)
    const currentContract = useSelector((state) => state.contract.currentContract)
    const dispatch = useDispatch()
    const toast = useToast()
    const [activeMarginMode, setActiveMarginMode] = useState(contractUserConfig?.marginMode || 1)
    const handleCurrentMarginMode = (mode) => {
        setActiveMarginMode(mode)
    }
    const handleConfirm = () => {
        let params = {
            coType: 1,
            symbol: (currentContract?.symbol || '').replace('.M-USD', ''),
            marginMode: activeMarginMode,
        }
        updateStockContractUserMargin(params)
            .then((res) => {
                if (res.extra.code === 0) {
                    toast.show({
                        message: '修改保证金模式成功',
                        type: 'success',
                        duration: 2000,
                        position: 'top',
                        offset: -80,
                    })
                }
                dispatch(
                    setContractUserConfig((prev) => {
                        return {
                            ...prev,
                            marginMode: activeMarginMode,
                        }
                    }),
                )
            })
            .catch((error) => {
                // 保证金切换失败 改回状态
                setActiveMarginMode(contractUserConfig?.marginMode)
                // if (error.code === 8010) {
                //     toast.show({
                //         message: '当前合约存在持仓,不支持调正保证金模式',
                //         type: 'error',
                //         duration: 2000,
                //         position: 'top',
                //         offset: -80,
                //     })
                // }
            })
        ref.current?.close()
    }
    useEffect(() => {
        setActiveMarginMode(contractUserConfig?.marginMode)
    }, [contractUserConfig])

    return (
        <BottomCard ref={ref} snapPoints={['55%']}>
            <View className="flex-col gap-[12px] px-3 mb-[12px]">
                <SettingRow
                    leftContent={{
                        value: '调整保证金模式',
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
                <View className="flex-row items-center gap-[4px] mb-3">
                    <Text className="text-[14px] font-[600] text-[--color-text]">AAPLE.DUSD</Text>
                    <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-background-primary100] rounded-[4px]">
                        <Text className="text-[--color-text-primary] text-center text-[12px] font-[400]">
                            永续
                        </Text>
                    </View>
                </View>
                <View className="flex-row items-center gap-[8px] ">
                    <TouchableOpacity
                        onPress={() => handleCurrentMarginMode(1)}
                        className={`flex-1 px-3 py-2 rounded-[8px] border ${activeMarginMode === 1 ? 'border-[--color-text]' : 'border-[--color-border-line]'}`}
                    >
                        <Text className="text-[14px] font-[500] text-[--color-text] text-center">
                            全仓
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => handleCurrentMarginMode(2)}
                        className={`flex-1 px-3 py-2 rounded-[8px] border ${activeMarginMode === 2 ? 'border-[--color-text]' : 'border-[--color-border-line]'}`}
                    >
                        <Text className="text-[14px] font-[500] text-[--color-text] text-center">
                            逐仓
                        </Text>
                    </TouchableOpacity>
                </View>

                <View className="flex-col  gap-[12px] ">
                    <Text className="text-[12px] font-[400] text-[--color-text-subtle]">
                        * 调整保证金模式仅对当前合约生效
                    </Text>
                    <Text className="text-[12px] font-[400] text-[--color-text-subtle]">
                        * 全仓保证金模式:
                        保证金资产相同的全仓仓位共享该资产的全仓保证金。在强平事件中，交易者可能会损失全部该保证金和该保证金资产下的所有全仓仓位。
                    </Text>
                    <Text className="text-[12px] font-[400] text-[--color-text-subtle]">
                        *
                        逐仓保证金模式:一定数量保证金被分配到仓位上。如果仓位保证金亏损到低于维持保证金的水平，仓位将被强平。在逐仓模式下，您可以为这个仓位添加和减少保证金。
                    </Text>
                </View>
            </View>
            <View className="px-3 border-t border-[--color-background-primary100] pt-[20px] ">
                <Button
                    title="确认"
                    type="black"
                    isRounded
                    fontColor={'--bg-color'}
                    onPress={handleConfirm}
                ></Button>
            </View>
        </BottomCard>
    )
})

export default ContractSwitchMarginDialog
