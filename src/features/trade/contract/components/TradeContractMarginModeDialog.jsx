import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { Pressable, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import BottomCard from '@/components/BottomCard'
import AppText from '@/components/AppText'
import { updateStockContractUserMargin } from '@/api/contract'
import { useToast } from '@/hooks/useToast.jsx'
import { proportStyles } from '@/styles/proportStyles'

function TradeContractMarginModeDialog(
    { symbol, contractType, currentMarginMode = 1, displaySymbol, onConfirm, onOpenChange },
    ref,
) {
    const toast = useToast()
    const { t } = useTranslation()
    const bottomSheetRef = useRef(null)
    const [activeMarginMode, setActiveMarginMode] = useState(currentMarginMode || 1)
    const [isUpdating, setIsUpdating] = useState(false)

    useEffect(() => {
        setActiveMarginMode(currentMarginMode || 1)
    }, [currentMarginMode])

    useImperativeHandle(ref, () => ({
        open: () => bottomSheetRef.current?.open(),
        close: () => bottomSheetRef.current?.close(),
    }))

    const updateMarginMode = (marginMode) => {
        setIsUpdating(true)
        updateStockContractUserMargin({
            coType: contractType,
            symbol,
            marginMode,
        })
            .then((res) => {
                if (res?.extra?.code === 0) {
                    toast.show({
                        message: t('stonks_margin_mode_changed_successfully'),
                        type: 'success',
                    })
                    onConfirm?.(marginMode)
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
            .finally(() => {
                setIsUpdating(false)
            })
    }

    const handleSelectMarginMode = (marginMode) => {
        if (isUpdating || marginMode === activeMarginMode) {
            return
        }

        setActiveMarginMode(marginMode)
        updateMarginMode(marginMode)
    }

    return (
        <BottomCard
            ref={bottomSheetRef}
            handleChanges={onOpenChange}
            handleAnimate={onOpenChange}
            handleDismiss={onOpenChange}
        >
            <View className="flex-col">
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text] font-[600] text-center"
                    style={proportStyles.fs18}
                >
                    {t('stonks_adjust_margin_mode')}
                </AppText>

                <View className="flex-col" style={[proportStyles.gap20, proportStyles.mt22]}>
                    <Pressable
                        onPress={() => handleSelectMarginMode(1)}
                        className={`border ${
                            activeMarginMode === 1
                                ? 'border-[--color-text] bg-[--color-background-secondary]'
                                : 'border-[--color-border-header3]'
                        }`}
                        style={[
                            proportStyles.ph14,
                            proportStyles.pv14,
                            proportStyles.br12,
                            proportStyles.gap12,
                        ]}
                    >
                        <AppText
                            fontFamily="medium"
                            className="font-[500] text-[--color-text]"
                            style={proportStyles.fs16}
                        >
                            {t('trade_charts_subtitle_riskreward_crossposition')}
                        </AppText>
                        <AppText
                            fontFamily="regular"
                            className="font-[400] text-[--color-text-weak]"
                            style={proportStyles.fs14}
                        >
                            {t('stonks_cross_margin_desc')}
                        </AppText>
                    </Pressable>
                    <Pressable
                        onPress={() => handleSelectMarginMode(2)}
                        className={`border ${
                            activeMarginMode === 2
                                ? 'border-[--color-text] bg-[--color-background-secondary]'
                                : 'border-[--color-border-header3]'
                        }`}
                        style={[
                            proportStyles.ph14,
                            proportStyles.pv14,
                            proportStyles.br12,
                            proportStyles.gap12,
                        ]}
                    >
                        <AppText
                            fontFamily="medium"
                            className="font-[500] text-[--color-text]"
                            style={proportStyles.fs16}
                        >
                            {t('trade_charts_subtitle_riskreward_isoposition')}
                        </AppText>
                        <AppText
                            fontFamily="regular"
                            className="font-[400] text-[--color-text-weak]"
                            style={proportStyles.fs14}
                        >
                            {t('stonks_isolated_margin_desc')}
                        </AppText>
                    </Pressable>
                </View>
            </View>
        </BottomCard>
    )
}

export default forwardRef(TradeContractMarginModeDialog)
