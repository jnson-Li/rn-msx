import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { Pressable, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useDispatch } from 'react-redux'

import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import AppText from '@/components/AppText'
import { updateStockContractUserMargin } from '@/api/contract'
import { useToast } from '@/hooks/useToast.jsx'
import { setContractUserConfig } from '@/store/slices/contractslices'
import { proportStyles } from '@/styles/proportStyles'
import TradePerpetualBadge from '@/features/trade/shared/components/TradePerpetualBadge'

function TradeContractMarginModeDialog(
    { symbol, contractType, currentMarginMode = 1, displaySymbol, onConfirm },
    ref,
) {
    const dispatch = useDispatch()
    const toast = useToast()
    const { t } = useTranslation()
    const bottomSheetRef = useRef(null)
    const [activeMarginMode, setActiveMarginMode] = useState(currentMarginMode || 1)

    useEffect(() => {
        setActiveMarginMode(currentMarginMode || 1)
    }, [currentMarginMode])

    useImperativeHandle(ref, () => ({
        open: () => bottomSheetRef.current?.open(),
        close: () => bottomSheetRef.current?.close(),
    }))

    const handleConfirm = () => {
        updateStockContractUserMargin({
            coType: contractType,
            symbol,
            marginMode: activeMarginMode,
        })
            .then((res) => {
                if (res?.extra?.code === 0) {
                    toast.show({
                        message: t('stonks_margin_mode_changed_successfully'),
                        type: 'success',
                    })
                    dispatch(
                        setContractUserConfig((prev) => ({
                            ...prev,
                            marginMode: activeMarginMode,
                        })),
                    )
                    onConfirm?.(activeMarginMode)
                    bottomSheetRef.current?.close()
                    return
                }

                setActiveMarginMode(currentMarginMode || 1)
                if (res?.extra?.msg) {
                    toast.show({
                        message: res.extra.msg,
                        type: 'error',
                    })
                }
            })
            .catch((error) => {
                console.warn('[TradeContractMarginModeDialog] update failed:', error)
            })
    }

    return (
        <BottomCard ref={bottomSheetRef}>
            <View className="flex-col" style={[proportStyles.gap12, proportStyles.mb12]}>
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text] font-[600]"
                    style={proportStyles.fs16}
                >
                    {t('stonks_adjust_margin_mode')}
                </AppText>

                <View className="flex-row items-center" style={[proportStyles.gap4, proportStyles.mb12]}>
                    <AppText
                        fontFamily="medium"
                        className="font-[600] text-[--color-text]"
                        style={proportStyles.fs14}
                        useFontForAllLanguages
                    >
                        {displaySymbol}
                    </AppText>
                    <TradePerpetualBadge />
                </View>

                <View className="flex-row items-center" style={proportStyles.gap8}>
                    <Pressable
                        onPress={() => setActiveMarginMode(1)}
                        className={`flex-1 border ${
                            activeMarginMode === 1
                                ? 'border-[--color-text]'
                                : 'border-[--color-border-line]'
                        }`}
                        style={[proportStyles.ph12, proportStyles.pv8, proportStyles.br8]}
                    >
                        <AppText
                            fontFamily="medium"
                            className="font-[500] text-[--color-text] text-center"
                            style={proportStyles.fs14}
                        >
                            {t('trade_charts_subtitle_riskreward_crossposition')}
                        </AppText>
                    </Pressable>
                    <Pressable
                        onPress={() => setActiveMarginMode(2)}
                        className={`flex-1 border ${
                            activeMarginMode === 2
                                ? 'border-[--color-text]'
                                : 'border-[--color-border-line]'
                        }`}
                        style={[proportStyles.ph12, proportStyles.pv8, proportStyles.br8]}
                    >
                        <AppText
                            fontFamily="medium"
                            className="font-[500] text-[--color-text] text-center"
                            style={proportStyles.fs14}
                        >
                            {t('trade_charts_subtitle_riskreward_isoposition')}
                        </AppText>
                    </Pressable>
                </View>

                <View className="flex-col" style={proportStyles.gap12}>
                    <AppText
                        fontFamily="medium"
                        className="font-[400] text-[--color-text-subtle]"
                        style={proportStyles.fs12}
                    >
                        * {t('stonks_adjusting_margin_applies_current_contract')}
                    </AppText>
                    <AppText
                        fontFamily="medium"
                        className="font-[400] text-[--color-text-subtle]"
                        style={proportStyles.fs12}
                    >
                        * {t('stonks_cross_margin_mode')}
                    </AppText>
                    <AppText
                        fontFamily="medium"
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
                    fontColor="#000000"
                    style={{ backgroundColor: '#BCFF2F' }}
                    onPress={handleConfirm}
                />
            </View>
        </BottomCard>
    )
}

export default forwardRef(TradeContractMarginModeDialog)
