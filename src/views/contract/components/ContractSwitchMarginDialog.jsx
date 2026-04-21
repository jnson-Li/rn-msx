import React, { forwardRef, useEffect, useState } from 'react'
import SettingRow from '@/components/SettingRow'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import { View, Pressable } from 'react-native'
import { useSelector, useDispatch } from 'react-redux'
import { setContractUserConfig } from '@/store/slices/contractslices.js'
import { updateStockContractUserMargin } from '@/api/contract.js'
import { useToast } from '@/hooks/useToast.jsx'
import { useTranslation } from 'react-i18next'
import { proportStyles } from '@/styles/proportStyles'
import AppText from '@/components/AppText'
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
                        type: 'success',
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
                        console.log('sada', res)
                        toast.show({
                            message: res.extra.msg,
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
        <BottomCard ref={ref}>
            <View className="flex-col" style={[proportStyles.gap12, proportStyles.mb12]}>
                <AppText fontFamily="medium" className="text-[--color-text] font-[600]" style={proportStyles.fs16}>
                    {t('stonks_adjust_margin_mode')}
                </AppText>
                <View
                    className="flex-row items-center"
                    style={[proportStyles.gap4, proportStyles.mb12]}
                >
                    <AppText fontFamily="medium" className="font-[600] text-[--color-text]" style={proportStyles.fs14} useFontForAllLanguages>
                        {currentContract?.type === 1
                            ? currentContract?.symbol + 'USDT'
                            : currentContract?.symbol}
                    </AppText>
                    <View
                        style={[proportStyles.pv2, proportStyles.ph6, proportStyles.br4]}
                        className="bg-[--color-bg-perpetual-t16]"
                    >
                        <AppText fontFamily="medium"
                            className="text-[--color-text-perpetual] text-center font-[400]"
                            style={proportStyles.fs12}
                        >
                            {t('trade_pricelist_subtab_perpetual')}
                        </AppText>
                    </View>
                </View>
                <View className="flex-row items-center" style={proportStyles.gap8}>
                    <Pressable
                        onPress={() => handleCurrentMarginMode(1)}
                        className={`flex-1 border ${activeMarginMode === 1 ? 'border-[--color-text]' : 'border-[--color-border-line]'}`}
                        style={[proportStyles.ph12, proportStyles.pv8, proportStyles.br8]}
                    >
                        <AppText fontFamily="medium"
                            className="font-[500] text-[--color-text] text-center"
                            style={proportStyles.fs14}
                        >
                            {t('trade_charts_subtitle_riskreward_crossposition')}
                        </AppText>
                    </Pressable>
                    <Pressable
                        onPress={() => handleCurrentMarginMode(2)}
                        className={`flex-1 border ${activeMarginMode === 2 ? 'border-[--color-text]' : 'border-[--color-border-line]'}`}
                        style={[proportStyles.ph12, proportStyles.pv8, proportStyles.br8]}
                    >
                        <AppText fontFamily="medium"
                            className="font-[500] text-[--color-text] text-center"
                            style={proportStyles.fs14}
                        >
                            {t('trade_charts_subtitle_riskreward_isoposition')}
                        </AppText>
                    </Pressable>
                </View>

                <View className="flex-col" style={proportStyles.gap12}>
                    <AppText fontFamily="medium"
                        className="font-[400] text-[--color-text-subtle]"
                        style={proportStyles.fs12}
                    >
                        * {t('stonks_adjusting_margin_applies_current_contract')}
                    </AppText>
                    <AppText fontFamily="medium"
                        className="font-[400] text-[--color-text-subtle]"
                        style={proportStyles.fs12}
                    >
                        * {t('stonks_cross_margin_mode')}
                    </AppText>
                    <AppText fontFamily="medium"
                        className="font-[400] text-[--color-text-subtle]"
                        style={proportStyles.fs12}
                    >
                        * {t('stonks_isolated_margin_mode')}
                    </AppText>
                </View>
            </View>
            <View
                className="border-t border-[--color-background-primary100]"
                style={proportStyles.pt20}
            >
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
