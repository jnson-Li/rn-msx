import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { Pressable, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useDispatch } from 'react-redux'

import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import StepSelector from '@/components/StepSelector'
import AppText from '@/components/AppText'
import { updateStockContractUserLeverage } from '@/api/contract'
import { useToast } from '@/hooks/useToast.jsx'
import { setContractUserConfig } from '@/store/slices/contractslices'
import { proportStyles } from '@/styles/proportStyles'

function buildLeverageMarks(leverTypes) {
    let minLeverage = 5
    let maxLeverage = 100

    if (leverTypes) {
        const levels = String(leverTypes)
            .split(',')
            .map(Number)
            .filter((item) => Number.isFinite(item))

        if (levels.length > 0) {
            minLeverage = Math.min(...levels)
            maxLeverage = Math.max(...levels)
        }
    }

    if (minLeverage === 1 && maxLeverage === 5) return [1, 2, 3, 4, 5]
    if (minLeverage === 1 && maxLeverage === 50) return [1, 10, 20, 30, 40, 50]
    if (minLeverage === 1 && maxLeverage === 75) return [1, 15, 30, 45, 60, 75]
    if (minLeverage === 1 && maxLeverage === 100) return [1, 25, 50, 75, 100]
    if (minLeverage === 1 && maxLeverage === 125) return [1, 25, 50, 75, 100, 125]

    const range = maxLeverage - minLeverage
    if (range <= 10) {
        return Array.from({ length: range + 1 }, (_, index) => minLeverage + index)
    }

    const marks = [minLeverage]
    for (let i = 5; i < maxLeverage; i += 5) {
        if (i > minLeverage) {
            marks.push(i)
        }
    }
    if (!marks.includes(maxLeverage)) {
        marks.push(maxLeverage)
    }
    return marks
}

function TradeContractLeverageDialog(
    { symbol, contractType, marginMode, leverage: currentLeverage = 1, leverTypes, onConfirm },
    ref,
) {
    const dispatch = useDispatch()
    const { t } = useTranslation()
    const toast = useToast()
    const bottomSheetRef = useRef(null)
    const [leverage, setLeverage] = useState(Number(currentLeverage || 1))
    const marks = useMemo(() => buildLeverageMarks(leverTypes), [leverTypes])

    useEffect(() => {
        setLeverage(Number(currentLeverage || 1))
    }, [currentLeverage])

    useImperativeHandle(ref, () => ({
        open: () => {
            setLeverage(Number(currentLeverage || 1))
            bottomSheetRef.current?.open()
        },
        close: () => bottomSheetRef.current?.close(),
    }))

    const leverageAdd = () => {
        if (marks.length === 0) return
        if (leverage >= Math.max(...marks)) return
        setLeverage((prev) => prev + 1)
    }

    const leverageReduce = () => {
        if (marks.length === 0) return
        if (leverage <= Math.min(...marks)) return
        setLeverage((prev) => prev - 1)
    }

    const handleConfirm = () => {
        updateStockContractUserLeverage({
            leverage,
            symbol,
            marginMode,
            coType: contractType,
        })
            .then(() => {
                toast.show({
                    message: t('stonks_adjust_leverage_success'),
                    type: 'success',
                })
                dispatch(
                    setContractUserConfig((prev) => ({
                        ...prev,
                        leverage,
                    })),
                )
                onConfirm?.(leverage)
                bottomSheetRef.current?.close()
            })
            .catch(() => {
                toast.show({
                    message: t('stonks_adjust_leverage_fail'),
                })
            })
    }

    return (
        <BottomCard ref={bottomSheetRef}>
            <AppText
                fontFamily="medium"
                className="text-[--color-text]"
                style={[proportStyles.fs16, { fontWeight: '600' }]}
            >
                {t('stonks_adjust_leverage')}
            </AppText>

            <View className="flex-row items-center justify-between" style={proportStyles.mt20}>
                <Pressable className="flex items-center justify-center" onPress={leverageReduce}>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-subtle]"
                        style={[proportStyles.fs30, { fontWeight: '400' }]}
                    >
                        -
                    </AppText>
                </Pressable>

                <AppText
                    fontFamily="medium"
                    useFontForAllLanguages
                    className="text-[--color-text]"
                    style={[proportStyles.fs20, proportStyles.mb9, { fontWeight: '400' }]}
                >
                    {leverage}X
                </AppText>

                <Pressable className="flex items-center justify-center" onPress={leverageAdd}>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-subtle]"
                        style={[proportStyles.fs30, { fontWeight: '400' }]}
                    >
                        +
                    </AppText>
                </Pressable>
            </View>

            {marks.length > 0 ? (
                <StepSelector
                    steps={marks}
                    value={leverage}
                    onValueChange={setLeverage}
                    customSymbol="X"
                />
            ) : null}

            <View style={proportStyles.mt20}>
                <View className="flex-row justify-between items-center" style={proportStyles.pt10}>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-subtle]"
                        style={proportStyles.fs12}
                    >
                        {t('stonks_leverage_set_to')}
                    </AppText>
                    <AppText
                        fontFamily="medium"
                        useFontForAllLanguages
                        className="text-[--color-text]"
                        style={[proportStyles.fs12, { fontWeight: 'bold' }]}
                    >
                        {`${leverage}X`}
                    </AppText>
                </View>

                <View className="flex-row justify-between items-center" style={proportStyles.pv16}>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-subtle]"
                        style={proportStyles.fs12}
                    >
                        {t('stonks_current_leverage')}
                    </AppText>
                    <AppText
                        fontFamily="medium"
                        useFontForAllLanguages
                        className="text-[--color-text]"
                        style={[proportStyles.fs12, { fontWeight: 'bold' }]}
                    >
                        {`${currentLeverage}X`}
                    </AppText>
                </View>

                <View className="flex-row justify-between items-center" style={proportStyles.pb10}>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-subtle]"
                        style={proportStyles.fs12}
                    >
                        {t('stonks_adjusting_leverage_orders')}
                    </AppText>
                </View>
            </View>

            <View style={proportStyles.pt20}>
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

export default forwardRef(TradeContractLeverageDialog)
