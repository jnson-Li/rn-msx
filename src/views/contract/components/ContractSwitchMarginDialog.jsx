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
import { useTranslation } from 'react-i18next'
import { scale } from '@/utils/size-matters'
const ContractSwitchMarginDialog = forwardRef((props, ref) => {
    const contractUserConfig = useSelector((state) => state.contract.contractUserConfig)
    const currentContract = useSelector((state) => state.contract.currentContract)
    const dispatch = useDispatch()
    const toast = useToast()
    const { t } = useTranslation()
    const [activeMarginMode, setActiveMarginMode] = useState(contractUserConfig?.marginMode || 1)
    const handleCurrentMarginMode = (mode) => {
        setActiveMarginMode(mode)
    }
    const handleConfirm = () => {
        let params = {
            coType: currentContract?.type,
            symbol: currentContract?.symbol,
            marginMode: activeMarginMode,
        }
        updateStockContractUserMargin(params)
            .then((res) => {
                if (res.extra.code === 0) {
                    toast.show({
                        message: t('stonks_margin_mode_changed_successfully'),
                        // type: 'success',
                        // duration: 2000,
                        // position: 'top',
                        // offset: -80,
                    })
                    dispatch(
                        setContractUserConfig((prev) => {
                            return {
                                ...prev,
                                marginMode: activeMarginMode,
                            }
                        }),
                    )
                } else {
                    // 保证金切换失败 改回状态
                    setActiveMarginMode(contractUserConfig?.marginMode)
                    if (res.extra.code === 8010) {
                        toast.show({
                            message: '当前合约存在持仓,不支持调正保证金模式',
                            type: 'error',
                            // duration: 2000,
                            // position: 'top',
                            // offset: -80,
                        })
                    }
                }
            })
            .catch((error) => {
                console.log(
                    'ContractSwitchMarginDialog/updateStockContractUserMargin>>>>>>error',
                    error,
                )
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
                        value: t('stonks_adjust_margin_mode'),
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
                <View className="flex-row items-center gap-[4px] mb-3">
                    <Text className="text-[14px] font-[600] text-[--color-text]">
                        {currentContract?.type === 1
                            ? currentContract?.symbol + 'USDT'
                            : currentContract?.symbol}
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
                <View className="flex-row items-center gap-[8px] ">
                    <TouchableOpacity
                        onPress={() => handleCurrentMarginMode(1)}
                        className={`flex-1 px-3 py-2 rounded-[8px] border ${activeMarginMode === 1 ? 'border-[--color-text]' : 'border-[--color-border-line]'}`}
                    >
                        <Text className="text-[14px] font-[500] text-[--color-text] text-center">
                            {t('trade_charts_subtitle_riskreward_crossposition')}
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => handleCurrentMarginMode(2)}
                        className={`flex-1 px-3 py-2 rounded-[8px] border ${activeMarginMode === 2 ? 'border-[--color-text]' : 'border-[--color-border-line]'}`}
                    >
                        <Text className="text-[14px] font-[500] text-[--color-text] text-center">
                            {t('trade_charts_subtitle_riskreward_isoposition')}
                        </Text>
                    </TouchableOpacity>
                </View>

                <View className="flex-col  gap-[12px] ">
                    <Text className="text-[12px] font-[400] text-[--color-text-subtle]">
                        * {t('stonks_adjusting_margin_applies_current_contract')}
                    </Text>
                    <Text className="text-[12px] font-[400] text-[--color-text-subtle]">
                        * {t('stonks_cross_margin_mode')}
                    </Text>
                    <Text className="text-[12px] font-[400] text-[--color-text-subtle]">
                        * {t('stonks_isolated_margin_mode')}
                    </Text>
                </View>
            </View>
            <View className="px-3 border-t border-[--color-background-primary100] pt-[20px] ">
                <Button
                    title={t('commonall_filter_btn_apply')}
                    type="black"
                    isRounded
                    fontColor={'#000000'}
                    style={{ backgroundColor: '#BCFF2F' }}
                    onPress={handleConfirm}
                ></Button>
            </View>
        </BottomCard>
    )
})

export default ContractSwitchMarginDialog
