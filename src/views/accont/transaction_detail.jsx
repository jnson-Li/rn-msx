import React, { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { View, Image, TouchableOpacity, Linking, Pressable } from 'react-native'
import AppText from '@/components/AppText'
import { useTranslation } from 'react-i18next'
import { truncateDecimalTrimZero } from '@/utils/utils'
import dayjs from 'dayjs'
import BigNumber from 'bignumber.js'
import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'
import BottomCard from '@/components/BottomCard.jsx'
import { useToast } from '@/hooks/useToast.jsx'
import Blurred3DBadge from '@/components/Blurred3DImage'
import { proportStyles } from '@/styles/proportStyles'
import { CopyIcon, OnlineServiceIcon } from '@/assets/icon'
import { showCustomerService } from '@/utils/intercom'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import usdtLogo from '@/assets/images/chain-logo/USDT.png'

export default function TransactionDetail({ route, navigation }) {
    const { t, i18n } = useTranslation()
    const toast = useToast()
    const { theme } = useSelector((state) => state.user)
    const bottomRef = useRef(null)
    const insets = useSafeAreaInsets()
    const [openDialog, setOpenDialog] = useState(false)

    const record = useMemo(() => route?.params || {}, [route?.params])

    useLayoutEffect(() => {
        navigation.setOptions({
            title:
                (record.type === 2 ? t('ipo_subscribe_deposit') : t('account_asset_withdraw')) +
                (i18n.language === 'en' ? ' ' : '') +
                t('commonall_resultpage_title_details'),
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
    }, [navigation, record.type, t, i18n])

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
        useCopyToClipboard(String(text)).then(() => {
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

    const Row = ({ label, value, onPressValue, valueStyle, showCopyIcon = false }) => {
        return (
            <View className="flex-row items-center justify-between" style={proportStyles.gap12}>
                <AppText
                    fontFamily="medium"
                    className="font-[400] text-[--color-text-subtle]"
                    style={[proportStyles.fs14, { width: '35%' }]}
                >
                    {label}
                </AppText>
                <Pressable
                    activeOpacity={onPressValue ? 0.7 : 1}
                    onPress={onPressValue}
                    disabled={!onPressValue}
                    style={[{ width: '65%' }, styles.valueWrap]}
                >
                    <AppText
                        fontFamily="medium"
                        className="font-[400] text-[--color-text] text-right"
                        style={[proportStyles.fs14, styles.valueText, valueStyle]}
                        numberOfLines={3}
                        useFontForAllLanguages
                    >
                        {value}
                    </AppText>
                    {showCopyIcon ? <CopyIcon size={proportStyles.w17.width} /> : null}
                </Pressable>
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
                <View
                    className="bg-[--color-background]"
                    style={[proportStyles.br8, proportStyles.gap20]}
                >
                    <Row label={t('stonks_transfer_network')} value={record.network || '--'} />
                    <Row
                        label={t('account_asset_address')}
                        value={record.address || '--'}
                        onPressValue={record.address ? () => handleCope(record.address) : undefined}
                        showCopyIcon={!!record.address}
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
            <View
                className="bg-[--color-background]"
                style={[proportStyles.br8, proportStyles.gap20]}
            >
                <Row label={t('account_asset_network')} value={record.network || '--'} />
                <Row
                    label={t('account_asset_address')}
                    value={record.address || '--'}
                    onPressValue={record.address ? () => handleCope(record.address) : undefined}
                    showCopyIcon={!!record.address}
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
    // const amountColor = record.type === 2 ? jsTheme[theme].colorTextSuccess : '#FF5000'
    return (
        <View
            className="flex-1 bg-[--color-background]"
            style={[proportStyles.ph20, { paddingBottom: insets.bottom + 20 }]}
        >
            <View className="w-full" style={[proportStyles.mt32, proportStyles.gap28]}>
                <View className="items-center" style={proportStyles.gap12}>
                    <View
                        style={[
                            styles.coinIconWrap,
                            { backgroundColor: jsTheme[theme].colorBorderHeader },
                        ]}
                    >
                        {record.coin === 'USDT' ? (
                            <Image source={usdtLogo} style={styles.coinIcon} />
                        ) : (
                            // <AppText fontFamily="medium" className="text-[14px] font-[600] text-[--color-text]" useFontForAllLanguages>
                            //     {record.coin || '--'}
                            // </AppText>
                            <Blurred3DBadge symbol={record.coin} src={record.iconUrl} />
                        )}
                    </View>

                    <View className="items-center" style={styles.amountBlockGap}>
                        <AppText
                            fontFamily="medium"
                            className="font-[600] text-[--color-text]"
                            style={[proportStyles.fs24]}
                            useFontForAllLanguages
                        >
                            {amountPrefix}
                            {truncateDecimalTrimZero(record.amount, 6, true)} {record.coin || ''}
                        </AppText>

                        <AppText
                            fontFamily="medium"
                            style={[proportStyles.fs14, { color: status.color }]}
                            className="font-[500]"
                            useFontForAllLanguages
                        >
                            {status.text}
                        </AppText>

                        {isWithdraw ? (
                            <Pressable
                                activeOpacity={0.8}
                                onPress={() => {
                                    setOpenDialog(true)
                                    bottomRef.current?.open?.()
                                }}
                            >
                                <AppText
                                    fontFamily="medium"
                                    className="font-[500]"
                                    style={[
                                        proportStyles.fs14,
                                        { color: jsTheme[theme].colorTextWarning },
                                    ]}
                                >
                                    {t('stonks_withdraw_not_arrived_title')}
                                </AppText>
                            </Pressable>
                        ) : null}
                    </View>
                </View>

                {infoBlock()}
            </View>

            {isWithdraw ? (
                <View className="flex-1 justify-end">
                    <Pressable
                        activeOpacity={0.9}
                        className="items-center justify-center"
                        style={{
                            ...proportStyles.mt24,
                            ...proportStyles.br8,
                            ...proportStyles.h48,
                            backgroundColor: jsTheme[theme].colorTextGreen,
                        }}
                        onPress={() => navigation.navigate('SelectAssetScreen', { type: 'send' })}
                    >
                        <AppText
                            fontFamily="medium"
                            className="font-[600]"
                            style={[proportStyles.fs16, { color: jsTheme[theme].colorTextBlack }]}
                        >
                            {t('stonks_submit_another')}
                        </AppText>
                    </Pressable>
                </View>
            ) : null}

            <BottomCard
                ref={bottomRef}
                // snapPoints={['35%']}
                handleChanges={(opened) => {
                    setOpenDialog(opened)
                }}
            >
                <View style={[styles.bottomCardContent]}>
                    <AppText
                        fontFamily="medium"
                        className="font-[600] text-[--color-text] leading-normal"
                        style={[proportStyles.fs18]}
                    >
                        {t('stonks_withdraw_not_arrived_title')}
                    </AppText>
                    <AppText
                        fontFamily="medium"
                        className="font-[400] text-[--color-text]"
                        style={proportStyles.fs14}
                    >
                        {t('stonks_withdraw_not_arrived_desc')}
                    </AppText>
                </View>
            </BottomCard>
        </View>
    )
}

const styles = {
    valueWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        ...proportStyles.gap8,
    },
    valueText: {
        flexShrink: 1,
    },
    coinIconWrap: {
        ...proportStyles.w48,
        ...proportStyles.h48,
        ...proportStyles.br24,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
    },
    coinIcon: { ...proportStyles.w50, ...proportStyles.h50, ...proportStyles.br48 },
    amountBlockGap: { ...proportStyles.gap6 },
    bottomCardContent: { ...proportStyles.gap16, ...proportStyles.pt10 },
}

// eth : https://etherscan.io/
// bsc : https://bscscan.com/
// base : https://basescan.org/
// sol : https://explorer.solana.com/
// tron : https://tronscan.org/#/
