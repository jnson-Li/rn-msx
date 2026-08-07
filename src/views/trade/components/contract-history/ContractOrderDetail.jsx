import React, { useEffect, useMemo, useLayoutEffect, useRef } from 'react'
import { View, StyleSheet, ScrollView, Pressable } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { useSelector } from 'react-redux'
import LottieView from 'lottie-react-native'

import AppText from '@/components/AppText'

import { proportionalScale, proportionalVerticalScale, ps } from '@/utils/size-matters'
import { proportStyles } from '@/styles/proportStyles'
import { truncateDecimalTrimZero } from '@/utils/utils'
import finishSmallDark from '@/assets/lottie/finish/small/finish_small_dark.json'
import finishSmallLight from '@/assets/lottie/finish/small/finish_small_light.json'
import failedDark from '@/assets/lottie/failed/failed_dark.json'
import failedLight from '@/assets/lottie/failed/failed_light.json'
import {
    formatContractQtyUnit,
    formatContractTime,
    formatContractSymbol,
} from '../../utils/contractHistoryUtils'

function getPnlColorClass(value) {
    const num = parseFloat(value)
    if (isNaN(num) || num === 0) return 'text-[--color-text]'
    return num > 0 ? 'text-[--color-text-up]' : 'text-[--color-text-down]'
}

function formatPnl(value) {
    if (value === undefined || value === null || value === '') return '--'
    const num = parseFloat(value)
    if (isNaN(num)) return '--'
    return num > 0 ? `+${value}` : String(value)
}

const getTriggerConditionText = ({ triggerType, openFlag, longFlag, price }, t) => {
    // 1: 无触发条件
    if (Number(triggerType) === 1) return '--'

    // 2/3: 触发条件需要根据开平仓&多空判断 >= 或 <=
    let operator = ''
    if (Number(triggerType) === 2) {
        operator =
            (Number(openFlag) === 1 && Number(longFlag) === 1) ||
            (Number(openFlag) === 2 && Number(longFlag) === 2)
                ? '>='
                : '<='
    } else if (Number(triggerType) === 3) {
        operator =
            (Number(openFlag) === 1 && Number(longFlag) === 1) ||
            (Number(openFlag) === 2 && Number(longFlag) === 2)
                ? '<='
                : '>='
    }

    return `${t('stonks_latest_price')}${operator}${price}`
}

const ContractOrderDetail = ({ route }) => {
    const { t } = useTranslation()
    const insets = useSafeAreaInsets()
    const navigation = useNavigation()
    const theme = useSelector((state) => state.user.theme)
    const animationRef = useRef(null)

    const record = useMemo(() => route?.params ?? {}, [route?.params])

    const status = Number(record?.status)
    const isSuccess = status === 2 || status === 3
    const statusAnimationSource = isSuccess
        ? theme === 'dark'
            ? finishSmallDark
            : finishSmallLight
        : theme === 'dark'
          ? failedDark
          : failedLight

    useEffect(() => {
        animationRef.current?.play()
    }, [statusAnimationSource])

    useLayoutEffect(() => {
        navigation.setOptions({
            headerTitle: () => (
                <AppText
                    className="text-[--color-text]"
                    style={[proportStyles.fs17, { fontWeight: '500' }]}
                    fontFamily="medium"
                >
                    {(record?.coType == 1 ? record?.symbol + 'USDT' : record?.symbol) + '永续'}
                </AppText>
            ),
        })
    }, [navigation, t, record?.symbol, record?.coType])

    const statusText =
        status === 2
            ? t('stonks_filled_full')
            : status === 3
              ? t('stonks_partially_filled')
              : status === 4
                ? t('swaptrade_list_colored_canceled')
                : t('commonall_resultpage_tag_failed')

    const symbolText = useMemo(() => formatContractSymbol(record), [record])
    const unit = useMemo(() => formatContractQtyUnit(record), [record])

    const sideText =
        Number(record?.longFlag) === 1 ? t('swaptrade_home_txs_buy') : t('swaptrade_home_txs_sell')
    const orderTypeText =
        Number(record?.orderType) === 1 ? t('stonks_limit_order') : t('stonks_market_order')

    const filledVol = record?.dealVol ?? record?.filledVol ?? record?.vol ?? '--'
    const totalVol = record?.vol ?? '--'

    const safeTruncate = (v) => {
        if (v === undefined || v === null || v === '' || v === '--') return '--'
        const raw = truncateDecimalTrimZero(v, 8, true)
        return raw ? raw : '--'
    }

    return (
        <View className="flex-1 bg-[--color-background]">
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[styles.container]}
            >
                <View style={styles.statusBlock}>
                    <LottieView
                        ref={animationRef}
                        source={statusAnimationSource}
                        style={[styles.statusAnimation, proportStyles.mb12, proportStyles.mt39]}
                        resizeMode="contain"
                        autoPlay={false}
                        loop={false}
                    />
                    <AppText
                        fontFamily="medium"
                        className={
                            isSuccess
                                ? 'text-[--color-text-green-deep]'
                                : 'text-[--color-text-subtle-weak]'
                        }
                        style={styles.statusText}
                        useFontForAllLanguages
                    >
                        {statusText}
                    </AppText>
                </View>

                <View style={proportStyles.gap12}>
                    <InfoRow label={t('xcard_order_id')} value={record?.orderNo ?? '--'} />

                    <InfoRow
                        label={t('commonall_enterfield_title_type')}
                        valueClassName="text-[--color-text-subtle]"
                        value={`${orderTypeText}/${sideText}`}
                    />

                    <InfoRow
                        label={t('已成交/数量')}
                        value={`${safeTruncate(filledVol)} / ${safeTruncate(totalVol)}`}
                    />

                    <InfoRow
                        label={`${t('stonks_entrust_price')}`}
                        value={
                            Number(record?.orderType) === 1
                                ? record?.price
                                : t('swaptrade_modal_dialog_option_market')
                        }
                    />

                    <InfoRow
                        label={t('stonks_trigger_condition')}
                        value={getTriggerConditionText(record, t)}
                    />

                    <InfoRow
                        label={`${t('stonks_filled_quantity')}(${unit})`}
                        value={`${safeTruncate(filledVol)}`}
                    />
                    <InfoRow
                        label={`${t('stonks_avg_trade_price')}`}
                        value={Number(record?.orderType) === 1 ? record?.price : record.avgPrice}
                    />
                </View>
                {/* 分割线 */}
                <View
                    style={[proportStyles.mt23, proportStyles.mb23]}
                    className="bg-[--color-background-primary100] h-[1px]"
                ></View>
                <View style={proportStyles.gap12}>
                    <InfoRow
                        label={t('commonall_column_tab_fees')}
                        value={record?.realFee ?? '--'}
                    />

                    <InfoRow
                        label={t('stonks_submit_time')}
                        value={formatContractTime(record?.ctime || record?.tradedTime)}
                    />

                    <InfoRow
                        label={t('stonks_realized_pnls')}
                        value={formatPnl(record?.realPnl)}
                        valueClassName={getPnlColorClass(record?.realPnl)}
                    />
                </View>
            </ScrollView>
        </View>
    )
}

const InfoRow = ({ label, value, valueClassName }) => {
    return (
        <View style={styles.row}>
            <AppText
                className="text-[--color-text-subtle]"
                style={styles.rowLabel}
                fontFamily="regular"
            >
                {label}
            </AppText>
            <AppText
                className={valueClassName || 'text-[--color-text]'}
                style={styles.rowValue}
                fontFamily="medium"
                useFontForAllLanguages
            >
                {value ?? '--'}
            </AppText>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: proportionalScale(20),
        paddingBottom: proportionalVerticalScale(24),
        flex: 1,
    },

    statusBlock: {
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: proportionalVerticalScale(29),
    },
    statusAnimation: {
        width: ps(72),
        height: ps(72),
    },
    statusText: {
        fontSize: proportionalScale(16),
    },

    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: proportionalScale(12),
    },
    rowLabel: {
        flexShrink: 1,
        fontSize: proportionalScale(14),
        lineHeight: proportionalScale(20),
    },
    rowValue: {
        fontSize: proportionalScale(14),
        textAlign: 'right',
        flexShrink: 0,
    },
})

export default ContractOrderDetail
