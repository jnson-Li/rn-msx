import React, { forwardRef, useCallback, useImperativeHandle, useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import BottomCard from '@/components/BottomCard'
import { scale } from '@/utils/size-matters'

// 数值格式化：千分位 + 两位小数，非法值返回 null（展示为 '--'）
function formatUsdtValue(value) {
    if (value === undefined || value === null || value === '') return null
    const num = Number(value)
    if (Number.isNaN(num)) return null
    const fixed = num.toFixed(2)
    const negative = fixed.startsWith('-')
    const abs = negative ? fixed.slice(1) : fixed
    const [intPart, decPart] = abs.split('.')
    const withSep = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    return `${negative ? '-' : ''}${withSep}.${decPart}`
}

function pnlColorClass(value) {
    const num = Number(value)
    if (value === undefined || value === null || value === '' || Number.isNaN(num) || num === 0) {
        return 'text-[--color-text]'
    }
    return num > 0 ? 'text-[--color-text-up]' : 'text-[--color-text-down]'
}

function DetailRow({ label, value, unit }) {
    const formatted = formatUsdtValue(value)
    return (
        <View className="flex-row items-center justify-between">
            <AppText className="text-[--color-text-subtle]" style={styles.detailText}>
                {label}
            </AppText>
            <AppText
                className={pnlColorClass(value)}
                style={styles.detailText}
                fontFamily="medium"
                useFontForAllLanguages
            >
                {formatted === null ? '--' : `${formatted} ${unit}`}
            </AppText>
        </View>
    )
}

function ContractRealizedPnlPopup(_props, ref) {
    const { t } = useTranslation()
    const bottomSheetRef = useRef(null)
    const [detail, setDetail] = useState(null)

    const handleBottomChanges = useCallback((visible) => {
        if (!visible) setDetail(null)
    }, [])

    const handleConfirm = useCallback(() => {
        bottomSheetRef.current?.close()
    }, [])

    useImperativeHandle(ref, () => ({
        open: (nextDetail) => {
            setDetail(nextDetail || null)
            bottomSheetRef.current?.open()
        },
        close: () => bottomSheetRef.current?.close(),
    }))

    const unit = detail?.unit || 'USDT'

    // 平仓收益：仅在部分平仓且有平仓收益（非 0）时展示，字段为 0 不显示
    const closeProfitNum = Number(detail?.closeProfit)
    const showCloseProfit =
        !!detail?.hasPartialClose &&
        detail?.closeProfit !== undefined &&
        detail?.closeProfit !== null &&
        detail?.closeProfit !== '' &&
        !Number.isNaN(closeProfitNum) &&
        closeProfitNum !== 0

    return (
        <BottomCard
            ref={bottomSheetRef}
            handleChanges={handleBottomChanges}
            contentStyle={styles.popup}
        >
            <View style={[styles.popupView]}>
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text] text-center"
                    style={styles.title}
                >
                    {t('stonks_realized_pnl')}
                </AppText>

                <View style={styles.detailContent}>
                    <DetailRow
                        label={t('stonks_realized_pnl')}
                        value={detail?.realizedPnl}
                        unit={unit}
                    />
                    {showCloseProfit ? (
                        <DetailRow
                            label={t('trade_contract_close_position_pnl')}
                            value={detail?.closeProfit}
                            unit={unit}
                        />
                    ) : null}
                    <DetailRow
                        label={t('trade_contract_funding_fee')}
                        value={detail?.fundingRate}
                        unit={unit}
                    />
                    <DetailRow
                        label={t('commonall_column_tab_fees')}
                        value={detail?.fee}
                        unit={unit}
                    />
                </View>

                <View className="h-[1px] bg-[--color-border-line]" />

                <AppText className="text-[--color-text-subtle]" style={styles.descriptionText}>
                    {t('trade_contract_realized_pnl_formula')}
                </AppText>

                <View style={styles.submitContent}>
                    <AppButton
                        type="contrast"
                        className="rounded-full"
                        style={styles.submitButton}
                        textStyle={styles.submitButtonText}
                        textClassName="font-medium"
                        onPress={handleConfirm}
                    >
                        {t('ok_component_okline_common_confirm')}
                    </AppButton>
                </View>
            </View>
        </BottomCard>
    )
}

const styles = StyleSheet.create({
    popup: {
        paddingHorizontal: 0,
        paddingTop: 0,
    },
    popupView: {
        paddingTop: scale(8),
    },
    title: {
        fontSize: scale(18),
        marginBottom: scale(24),
    },
    detailContent: {
        gap: scale(12),
        paddingBottom: scale(24),
        paddingHorizontal: scale(24),
    },
    detailText: {
        fontSize: scale(14),
    },
    descriptionText: {
        paddingTop: scale(20),
        paddingBottom: scale(10),
        fontSize: scale(12),
        paddingHorizontal: scale(20),
    },
    submitContent: {
        paddingTop: scale(10),
        paddingBottom: scale(20),
        paddingHorizontal: scale(16),
    },
    submitButton: {
        height: scale(44),
    },
    submitButtonText: {
        fontSize: scale(14),
    },
})

export default forwardRef(ContractRealizedPnlPopup)
