import React, { useCallback, useMemo } from 'react'
import { View, StyleSheet, Pressable } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import dayjs from 'dayjs'
import Icon from '@/components/Icon'
import AppText from '@/components/AppText'
import { CopyIcon } from '@/assets/icon'
import { proportStyles } from '@/styles/proportStyles'
import {
    proportionalVerticalScale,
    proportionalFontScale,
    proportionalScale,
} from '@/utils/size-matters'
import { truncateDecimalTrimZero } from '@/utils/utils'
import { useToast } from '@/hooks/useToast.jsx'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import IpoRecordDetailSkeleton from './components/IpoRecordDetailSkeleton'
import { useIpoOrderDetail } from './hooks/useIpoOrderDetail'
import { formatRedeemDetailAmount, formatUsdtPrice } from './ipoRecordFormat'
import { getRedeemDetailStatusInfo, REDEEM_DETAIL_STATUS } from './redeemDetailStatus'

const scaleUp = (size) => proportionalScale(size)

function DetailRow({ label, value, showCopy, onCopy }) {
    return (
        <View style={styles.detailRow}>
            <AppText
                fontFamily="regular"
                className="text-[--color-text-subtle]"
                style={proportStyles.fs14}
            >
                {label}
            </AppText>
            <Pressable
                style={styles.detailValueWrap}
                onPress={showCopy ? onCopy : undefined}
                disabled={!showCopy}
            >
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text] text-right"
                    style={proportStyles.fs14}
                    useFontForAllLanguages
                    numberOfLines={2}
                >
                    {value}
                </AppText>
                {showCopy ? <CopyIcon size={proportionalScale(14)} /> : null}
            </Pressable>
        </View>
    )
}

function formatTime(value) {
    if (!value) return '--'
    return dayjs(value).format('YYYY-MM-DD HH:mm:ss')
}

export default function IpoRedeemDetail({ route, navigation }) {
    const { t } = useTranslation()
    const toast = useToast()
    const theme = useSelector((s) => s.user.theme)
    const { record, loading } = useIpoOrderDetail(route)

    const statusInfo = useMemo(
        () => getRedeemDetailStatusInfo(REDEEM_DETAIL_STATUS.REDEEM_SUCCESS, theme, t),
        [theme, t],
    )

    const StatusIcon = statusInfo.Icon
    const orderNo = record?.orderNo ?? '--'

    const handleCopyOrderNo = useCallback(() => {
        if (!orderNo || orderNo === '--') return
        useCopyToClipboard(String(orderNo)).then(() => {
            toast.show({
                message: t('commonall_toast_text_copied'),
                type: 'success',
            })
        })
    }, [orderNo, t, toast])

    return (
        <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-[--bg-color]" style={styles.safeArea}>
            <View style={styles.topBar}>
                <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
                    <Icon size={20} className="text-[--color-text]" icon="&#xe6e1;" />
                </Pressable>
                <AppText className="text-[--color-text]" style={styles.topTitle} fontFamily="medium">
                    {t('ipo_redeem_detail_title')}
                </AppText>
                <View style={styles.topRightPlaceholder} />
            </View>

            {loading ? (
                <IpoRecordDetailSkeleton rows={5} />
            ) : (
                <View style={styles.content}>
                    <View style={styles.summary}>
                        <AppText
                            fontFamily="semibold"
                            className="text-[--color-text] text-center"
                            style={styles.amountText}
                            useFontForAllLanguages
                        >
                            {formatRedeemDetailAmount(record)}
                        </AppText>
                        <View style={styles.statusRow}>
                            <StatusIcon size={scaleUp(16)} />
                            <AppText
                                fontFamily="medium"
                                style={[proportStyles.fs14, { color: statusInfo.color }]}
                            >
                                {statusInfo.text}
                            </AppText>
                        </View>
                    </View>

                    <View style={styles.infoBlock}>
                        <DetailRow
                            label={t('xcard_order_id')}
                            value={orderNo}
                            showCopy={orderNo !== '--'}
                            onCopy={handleCopyOrderNo}
                        />
                        <DetailRow
                            label={t('ipo_redeem_detail_target')}
                            value={record?.name || '--'}
                        />
                        <DetailRow
                            label={t('ipo_redeem_detail_price')}
                            value={formatUsdtPrice(record?.price)}
                        />
                        <DetailRow
                            label={t('account_asset_estimated_arrival_time')}
                            value={formatTime(record?.ctime)}
                        />
                        <DetailRow
                            label={t('ipo_redeem_detail_related_fee')}
                            value={
                                record?.relatedFees != null
                                    ? `${truncateDecimalTrimZero(record.relatedFees, 6, true)} USDT`
                                    : '--'
                            }
                        />
                    </View>
                </View>
            )}
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
    },
    topBar: {
        height: proportionalVerticalScale(52),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: proportionalScale(20),
    },
    backBtn: {
        width: proportionalScale(22),
        height: proportionalScale(22),
        justifyContent: 'center',
        alignItems: 'center',
    },
    topTitle: {
        fontSize: proportionalFontScale(17),
        lineHeight: proportionalFontScale(22),
        fontWeight: '500',
    },
    topRightPlaceholder: {
        width: proportionalScale(22),
        height: proportionalScale(22),
    },
    content: {
        paddingHorizontal: proportionalScale(20),
        paddingTop: proportionalVerticalScale(39),
        gap: proportionalVerticalScale(29),
    },
    summary: {
        alignItems: 'center',
        gap: proportionalVerticalScale(4),
    },
    amountText: {
        fontSize: proportionalFontScale(24),
        lineHeight: proportionalFontScale(32),
        fontWeight: '600',
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(4),
    },
    infoBlock: {
        gap: proportionalVerticalScale(12),
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        minHeight: proportionalVerticalScale(20),
    },
    detailValueWrap: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: proportionalScale(4),
        marginLeft: proportionalScale(16),
    },
})
