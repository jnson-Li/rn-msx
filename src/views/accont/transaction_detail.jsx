import React, { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { View, Text, Image, TouchableOpacity, Linking, Pressable } from 'react-native'
import { useTranslation } from 'react-i18next'
import { truncateDecimalTrimZero, copyText } from '@/utils/utils'
import dayjs from 'dayjs'
import BigNumber from 'bignumber.js'
import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'
import BottomCard from '@/components/BottomCard.jsx'
import { useToast } from '@/hooks/useToast.jsx'
import Blurred3DBadge from '@/components/Blurred3DImage'
import { scale, verticalScale } from '@/utils/size-matters'
import { OnlineServiceIcon } from '@/assets/icon'
import { showCustomerService } from '@/utils/intercom'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import usdtLogo from '@/assets/images/chain-logo/USDT.png'

export default function TransactionDetail({ route, navigation }) {
    const { t } = useTranslation()
    const toast = useToast()
    const { theme } = useSelector((state) => state.user)
    const bottomRef = useRef(null)
    const insets = useSafeAreaInsets()
    const [openDialog, setOpenDialog] = useState(false)

    const record = useMemo(() => route?.params || {}, [route?.params])

    useLayoutEffect(() => {
        navigation.setOptions({
            title:
                (record.type === 2
                    ? t('commonall_column_tab_receive')
                    : t('account_asset_withdraw')) + t('commonall_resultpage_title_details'),
            headerRight: () => (
                <Pressable
                    onPress={() => {
                        showCustomerService && showCustomerService()
                    }}
                >
                    <OnlineServiceIcon size={22} />
                </Pressable>
            ),
        })
    }, [navigation, record.type, t])

    const getStatusText = (status) => {
        switch (status) {
            case '1':
                return {
                    color: '--color-text-hint-success',
                    text: t('swaptrade_order_status_succeed'),
                    icons: 'icon-success',
                }
            case '2':
                return {
                    color: '--color-text-market-error',
                    text: t('okd_upload_list_failed'),
                    icons: 'icon-fail',
                }
            default:
                return {
                    color: '--color-text-warning',
                    text: t('processing'),
                    icons: 'icon-prossing',
                }
        }
    }

    const handleCope = (text) => {
        if (!text) return
        copyText(String(text)).then(() => {
            toast.show({
                message: t('commonall_toast_text_copied'),
                type: 'success',
            })
        })
    }
    // 计算实际手续费
    const calcFee = (fee, fixFee) => {
        return new BigNumber(String(fee)).plus(new BigNumber(String(fixFee || 0))).toString()
    }

    const Row = ({ label, value, onPressValue, valueStyle }) => {
        return (
            <View className="flex-row items-center justify-between" style={styles.row}>
                <Text
                    style={{ width: '35%' }}
                    className="text-[14px] font-[400] text-[--color-text-subtle]"
                >
                    {label}
                </Text>
                <TouchableOpacity
                    activeOpacity={onPressValue ? 0.7 : 1}
                    onPress={onPressValue}
                    disabled={!onPressValue}
                    style={{ width: '65%' }}
                >
                    <Text
                        className="text-[14px] font-[400] text-[--color-text] text-right"
                        style={valueStyle}
                        numberOfLines={3}
                    >
                        {value}
                    </Text>
                </TouchableOpacity>
            </View>
        )
    }

    const openExplorer = async () => {
        const url = record?.explorerUrl
        if (!url) return
        const canOpen = await Linking.canOpenURL(url)
        if (canOpen) Linking.openURL(url)
    }

    const infoBlock = () => {
        const isWithdraw = record.type === 1

        if (isWithdraw) {
            return (
                <View className="rounded-lg bg-[--color-background]" style={{ gap: 20 }}>
                    <Row label={t('stonks_transfer_network')} value={record.network || '--'} />
                    <Row
                        label={t('account_asset_address')}
                        value={record.address || '--'}
                        // onPressValue={() => handleCope(record.address)}
                    />
                    <Row
                        label={t('stonks_transaction_hash')}
                        value={record.txHash || '--'}
                        onPressValue={record.txHash ? openExplorer : undefined}
                        valueStyle={record.txHash ? { textDecorationLine: 'underline' } : undefined}
                    />
                    <Row
                        label={t('commonall_enterfield_text_amount_ccy')}
                        value={`-${truncateDecimalTrimZero(record.amount, 6, true)} ${record.coin || ''}`}
                    />
                    <Row
                        label={t('stonks_network_fee')}
                        value={`${truncateDecimalTrimZero(calcFee(record.fee, record.fixFee), 6, true)} ${
                            record.coin || ''
                        }`}
                    />
                    <Row
                        label={t('stonks_submit_time')}
                        value={
                            record.timestamp
                                ? dayjs(record.timestamp).format('YYYY-MM-DD HH:mm')
                                : '--'
                        }
                    />
                    <Row
                        label={t('xcard_order_id')}
                        value={record.orderNo || '--'}
                        // onPressValue={() => handleCope(record.orderNo)}
                    />
                </View>
            )
        }

        return (
            <View className="rounded-lg bg-[--color-background]" style={{ gap: 20 }}>
                <Row label={t('account_asset_network')} value={record.network || '--'} />
                <Row
                    label={t('account_asset_address')}
                    value={record.address || '--'}
                    // onPressValue={() => handleCope(record.address)}
                />
                <Row
                    label={t('stonks_transaction_hash')}
                    value={record.txHash || '--'}
                    onPressValue={record.explorerUrl ? openExplorer : undefined}
                    valueStyle={
                        record.explorerUrl ? { textDecorationLine: 'underline' } : undefined
                    }
                />
                <Row
                    label={t('xcard_recharge_rate')}
                    value={record.feeRate != null ? `${Number(record.feeRate) * 100}%` : '--'}
                />
                <Row
                    label={t('xcard_actual_fee')}
                    value={`${truncateDecimalTrimZero(calcFee(record.fee, record.fixFee), 6, true)} ${
                        record.coin || ''
                    }`}
                />
                <Row
                    label={t('xcard_recharge_account')}
                    value={
                        record.accountType == 1
                            ? t('account_asset_trading_account')
                            : t('xcard_funding_account')
                    }
                />
                <Row
                    label={t('account_asset_arrival_time')}
                    value={
                        record.timestamp ? dayjs(record.timestamp).format('YYYY-MM-DD HH:mm') : '--'
                    }
                />
                <Row
                    label={t('xcard_order_id')}
                    value={record.orderNo || '--'}
                    // onPressValue={() => handleCope(record.orderNo)}
                />
            </View>
        )
    }

    const status = getStatusText(record.status)
    const isWithdraw = record.type === 1
    const amountPrefix = record.type === 2 ? '+' : '-'
    const amountColor = record.type === 2 ? jsTheme[theme].colorTextSuccess : '#FF5000'
    return (
        <View
            className="flex-1 bg-[--color-background] px-[20px] pb-4"
            style={{ paddingBottom: insets.bottom + 20 }}
        >
            <View className="mt-8 w-full" style={styles.pageGap}>
                <View className="items-center" style={styles.headerGap}>
                    <View
                        style={[
                            styles.coinIconWrap,
                            { backgroundColor: jsTheme[theme].colorBorderHeader },
                        ]}
                    >
                        {record.coin === 'USDT' ? (
                            <Image source={usdtLogo} style={styles.coinIcon} />
                        ) : (
                            // <Text className="text-[14px] font-[600] text-[--color-text]">
                            //     {record.coin || '--'}
                            // </Text>
                            <Blurred3DBadge symbol={record.coin} src={record.iconUrl} />
                        )}
                    </View>

                    <View className="items-center" style={styles.amountBlockGap}>
                        <Text
                            className="text-[24px] font-[600] text-[--color-text]"
                            style={{ color: amountColor }}
                        >
                            {amountPrefix}
                            {truncateDecimalTrimZero(record.amount, 6, true)} {record.coin || ''}
                        </Text>

                        <Text style={{ color: status.color }} className="text-[14px] font-[500]">
                            {status.text}
                        </Text>

                        {isWithdraw ? (
                            <TouchableOpacity
                                activeOpacity={0.8}
                                onPress={() => {
                                    setOpenDialog(true)
                                    bottomRef.current?.open?.()
                                }}
                            >
                                <Text
                                    className="text-[14px] font-[500]"
                                    style={{ color: jsTheme[theme].colorTextWarning }}
                                >
                                    {t('stonks_withdraw_not_arrived_title')}
                                </Text>
                            </TouchableOpacity>
                        ) : null}
                    </View>
                </View>

                {infoBlock()}
            </View>

            {isWithdraw ? (
                <View className="flex-1 justify-end">
                    <TouchableOpacity
                        activeOpacity={0.9}
                        className="mt-6 rounded-lg items-center justify-center"
                        style={{
                            height: verticalScale(48),
                            backgroundColor: jsTheme[theme].colorTextGreen,
                        }}
                        onPress={() => navigation.navigate('SelectAssetScreen', { type: 'send' })}
                    >
                        <Text
                            className="text-[16px] font-[600]"
                            style={{ color: jsTheme[theme].colorTextBlack }}
                        >
                            {t('stonks_submit_another')}
                        </Text>
                    </TouchableOpacity>
                </View>
            ) : null}

            <BottomCard
                ref={bottomRef}
                snapPoints={['35%']}
                handleChanges={(opened) => {
                    setOpenDialog(opened)
                }}
            >
                <View className="px-5" style={styles.bottomCardContent}>
                    <Text className="text-[18px] font-[600] text-[--color-text]">
                        {t('stonks_withdraw_not_arrived_title')}
                    </Text>
                    <Text className="text-[14px] font-[400] text-[--color-text]">
                        {t('stonks_withdraw_not_arrived_desc')}
                    </Text>
                </View>
            </BottomCard>
        </View>
    )
}

const styles = {
    row: { gap: scale(12) },
    pageGap: { gap: verticalScale(28) },
    headerGap: { gap: verticalScale(12) },
    coinIconWrap: {
        width: scale(48),
        height: scale(48),
        borderRadius: scale(24),
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
    },
    coinIcon: { width: scale(48), height: scale(48) },
    amountBlockGap: { gap: verticalScale(6) },
    bottomCardContent: { gap: verticalScale(16), paddingTop: verticalScale(10) },
}

// eth : https://etherscan.io/
// bsc : https://bscscan.com/
// base : https://basescan.org/
// sol : https://explorer.solana.com/
// tron : https://tronscan.org/#/
