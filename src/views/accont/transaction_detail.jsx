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
import { CopyIcon, OnlineServiceIcon, RightArrow2 } from '@/assets/icon'
import TransactionStatusIcon from '@/assets/icon/accont/TransactionStatusIcon'
import { showCustomerService } from '@/utils/intercom'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import usdtLogo from '@/assets/images/chain-logo/USDT.png'
import usdcLogo from '@/assets/images/chain-logo/USDC.png'
import usdgLogo from '@/assets/images/chain-logo/USDG.png'
import {
    getRechargeCategoryLabel,
    isMsxRechargeDetailCategory,
    isMsxWithdrawDetailCategory,
} from '@/views/accont/utils/depositWithdrawCategory'
const getScaledSize = (size) => proportStyles.w1.width * size

export default function TransactionDetail({ route, navigation }) {
    const { t, i18n } = useTranslation()
    const toast = useToast()
    const { theme } = useSelector((state) => state.user)
    const bottomRef = useRef(null)
    const insets = useSafeAreaInsets()
    const [openDialog, setOpenDialog] = useState(false)

    const iconSize14 = proportStyles.w14.width
    const record = useMemo(() => route?.params || {}, [route?.params])
    const isInternalTransfer = record.bizType === 'internal_transfer'
    const isInternalTransferIn = isInternalTransfer && Number(record.direction) === 2
    const isInternalTransferOut = isInternalTransfer && !isInternalTransferIn

    useLayoutEffect(() => {
        const titlePrefix = isInternalTransfer
            ? t('internal_transfer_submit')
            : record.type === 2
              ? t('ipo_subscribe_deposit')
              : t('account_asset_withdraw')
        navigation.setOptions({
            title:
                titlePrefix +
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
    }, [navigation, record.type, isInternalTransfer, t, i18n])

    const getStatusText = (status, statusScheme) => {
        const palette = jsTheme[theme]
        const normalized = String(status)

        // 充值通知入口：0 失败 / 1 已完成 / 2 处理中
        if (statusScheme === 'notice') {
            switch (normalized) {
                case '0':
                    return {
                        color: palette.colorTextError,
                        text: t('okd_upload_list_failed'),
                        type: 'failed',
                    }
                case '1':
                    return {
                        color: palette.colorTextSuccess,
                        text: t('swaptrade_order_status_succeed'),
                        type: 'success',
                    }
                case '2':
                default:
                    return {
                        color: theme === 'dark' ? palette.colorTextWarning : '#F6A623',
                        text: t('processing'),
                        type: 'processing',
                    }
            }
        }

        // 内部转账：1 待审核 / 2 通过 / 3 拒绝 / 4 最终失败
        if (statusScheme === 'internal') {
            switch (Number(status)) {
                case 1:
                    return {
                        color: theme === 'dark' ? palette.colorTextWarning : '#F6A623',
                        text: t('internal_transfer_status_pending'),
                        type: 'processing',
                    }
                case 2:
                    return {
                        color: palette.colorTextSuccess,
                        text: t('swaptrade_order_status_succeed'),
                        type: 'success',
                    }
                case 3:
                    return {
                        color: palette.colorTextError,
                        text: t('internal_transfer_status_rejected'),
                        type: 'failed',
                    }
                case 4:
                    return {
                        color: palette.colorTextError,
                        text: t('internal_transfer_status_failed'),
                        type: 'failed',
                    }
                default:
                    return {
                        color: theme === 'dark' ? palette.colorTextWarning : '#F6A623',
                        text: t('processing'),
                        type: 'processing',
                    }
            }
        }

        // 充值/提现记录等默认入口：1 成功 / 2 失败 / 其他 处理中
        switch (normalized) {
            case '1':
                return {
                    color: palette.colorTextSuccess,
                    text: t('swaptrade_order_status_succeed'),
                    type: 'success',
                }
            case '2':
                return {
                    color: palette.colorTextError,
                    text: t('okd_upload_list_failed'),
                    type: 'failed',
                }
            default:
                return {
                    color: theme === 'dark' ? palette.colorTextWarning : '#F6A623',
                    text: t('processing'),
                    type: 'processing',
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

    const Row = ({
        label,
        value,
        onPressValue,
        valueStyle,
        showCopyIcon = false,
        showRightArrow = false,
        numberOfLines = 3,
    }) => {
        return (
            <View className="flex-row items-center" style={proportStyles.gap24}>
                <AppText
                    fontFamily="medium"
                    className="font-[400] text-[--color-text-subtle]"
                    style={[proportStyles.fs14, styles.labelText]}
                >
                    {label}
                </AppText>
                <Pressable
                    activeOpacity={onPressValue ? 0.7 : 1}
                    onPress={onPressValue}
                    disabled={!onPressValue}
                    style={styles.valueWrap}
                >
                    <AppText
                        fontFamily="medium"
                        className="font-[400] text-[--color-text] text-right"
                        style={[proportStyles.fs14, styles.valueText, valueStyle]}
                        numberOfLines={numberOfLines}
                        useFontForAllLanguages
                    >
                        {value}
                    </AppText>
                    {showCopyIcon ? <CopyIcon size={proportStyles.w17.width} /> : null}
                    {showRightArrow ? <RightArrow2 size={iconSize14} /> : null}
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

    const getAccountLabel = () =>
        record.accountType == 1 ? t('account_asset_trading_account') : t('xcard_funding_account')

    const getCoinText = () => record.coin || record.symbol || ''

    const getDetailAmountText = (isOut) => {
        const prefix = isOut ? '-' : '+'
        return `${prefix}${truncateDecimalTrimZero(record.amount, 6, true)} ${getCoinText()}`
    }

    const getPaymentEmail = () => record.from_email ?? record.fromEmail ?? '--'

    const getInternalCounterpart = () =>
        record.counterpartyUid ||
        record.counterpartyEmail ||
        '--'

    const getInternalOrderNo = () => record.orderSn || '--'

    const getInternalTime = () =>record.applyTime || '--'

    const arrivalTimeRow = (
        <Row
            label={t('account_asset_arrival_time')}
            value={record.timestamp ? dayjs(record.timestamp).format('YYYY-MM-DD HH:mm') : '--'}
        />
    )

    const orderIdRow = <Row label={t('xcard_order_id')} value={record.orderNo || '--'} />

    const msxTransferDetailBlock = (isWithdraw) => {
        const paymentEmail = getPaymentEmail()
        return (
            <>
                <Row
                    label={t('commonall_enterfield_title_type')}
                    value={getRechargeCategoryLabel(record.category, t)}
                />
                <Row
                    label={t('recharge_payment_email')}
                    value={paymentEmail}
                    onPressValue={
                        paymentEmail !== '--' ? () => handleCope(paymentEmail) : undefined
                    }
                    showCopyIcon={paymentEmail !== '--'}
                />
                <Row
                    label={t('commonall_enterfield_text_amount_ccy')}
                    value={getDetailAmountText(isWithdraw)}
                />
                <Row label={t('xcard_recharge_account')} value={getAccountLabel()} />
                <Row label={t('recharge_remark')} value={record.memo || '--'} />
                {arrivalTimeRow}
                {orderIdRow}
            </>
        )
    }

    const internalTransferDetailBlock = () => {
        const counterpart = getInternalCounterpart()
        const orderNo = getInternalOrderNo()
        const timeValue = getInternalTime()
        const palette = jsTheme[theme]

        return (
            <>
                <Row
                    label={t('xcard_order_id')}
                    value={String(orderNo)}
                    onPressValue={orderNo !== '--' ? () => handleCope(orderSn) : undefined}
                    showCopyIcon={orderNo !== '--'}
                />
                <Row
                    label={t('commonall_enterfield_title_type')}
                    value={t('recharge_category_msx_transfer')}
                />
                <Row
                    label={
                        isInternalTransferIn
                            ? t('internal_transfer_detail_in_account')
                            : t('internal_transfer_detail_out_account')
                    }
                    value={String(counterpart)}
                    onPressValue={
                        counterpart !== '--' ? () => handleCope(counterpart) : undefined
                    }
                    showCopyIcon={counterpart !== '--'}
                />
                <Row
                    label={t('commonall_enterfield_text_amount_ccy')}
                    value={getDetailAmountText(isInternalTransferOut)}
                />
                <Row
                    label={t('internal_transfer_fee')}
                    value={t('internal_transfer_free')}
                    valueStyle={{ color: palette.colorTextSuccess }}
                />
                <Row
                    label={t('recharge_remark')}
                    value={record.memo || '--'}
                    numberOfLines={2}
                />
                <Row
                    label={t('stonks_submit_time')}
                    value={timeValue ? dayjs(timeValue).format('YYYY-MM-DD HH:mm') : '--'}
                />
            </>
        )
    }

    const infoBlock = () => {
        if (isInternalTransfer) {
            return (
                <View className="bg-[--color-background]" style={[styles.infoBlockCard]}>
                    {internalTransferDetailBlock()}
                </View>
            )
        }

        const isWithdraw = record.type === 1
        const isMsxRechargeDetail = !isWithdraw && isMsxRechargeDetailCategory(record.category)
        const isMsxWithdrawDetail = isWithdraw && isMsxWithdrawDetailCategory(record.category)

        if (isMsxRechargeDetail || isMsxWithdrawDetail) {
            return (
                <View className="bg-[--color-background]" style={[styles.infoBlockCard]}>
                    {msxTransferDetailBlock(isWithdraw)}
                </View>
            )
        }

        if (isWithdraw) {
            return (
                <View className="bg-[--color-background]" style={[styles.infoBlockCard]}>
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
                        showRightArrow={!!record.txHash}
                    />
                    <Row
                        label={t('commonall_enterfield_text_amount_ccy')}
                        value={getDetailAmountText(true)}
                    />
                    <Row
                        label={t('stonks_network_fee')}
                        value={`${truncateDecimalTrimZero(record.fee, 6, true)} ${
                            record.coin || ''
                        }`}
                    />
                    {arrivalTimeRow}
                    {orderIdRow}
                </View>
            )
        }

        return (
            <View className="bg-[--color-background]" style={[styles.infoBlockCard]}>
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
                    showRightArrow={!!record.explorerUrl}
                />
                {/* <Row
                    label={t('xcard_recharge_rate')}
                    value={record.feeRate != null ? `${Number(record.feeRate) * 100}%` : '--'}
                />
                <Row
                    label={t('xcard_actual_fee')}
                    value={`${truncateDecimalTrimZero(calcFee(record.fee, record.fixFee), 6, true)} ${
                        record.coin || ''
                    }`}
                /> */}
                <Row label={t('xcard_recharge_account')} value={getAccountLabel()} />
                {arrivalTimeRow}
                {orderIdRow}
            </View>
        )
    }
    const status = getStatusText(
        record.status,
        isInternalTransfer ? 'internal' : record.statusScheme,
    )
    const isWithdraw = record.type === 1
    const amountPrefix = isInternalTransfer
        ? isInternalTransferIn
            ? '+'
            : '-'
        : record.type === 2
          ? '+'
          : '-'
    const showNotArrivedAndAgain = isWithdraw || isInternalTransfer
    // const amountColor = record.type === 2 ? jsTheme[theme].colorTextSuccess : '#FF5000'
    return (
        <View
            className="flex-1 bg-[--color-background]"
            style={[proportStyles.ph20, { paddingBottom: insets.bottom + 20 }]}
        >
            <View className="w-full" style={[proportStyles.mt32, proportStyles.gap28]}>
                <View className="items-center" style={proportStyles.gap12}>
                    <View style={[styles.coinIconWrap]}>
                        {getCoinText() === 'USDT' ? (
                            <Image source={usdtLogo} style={styles.coinIcon} />
                        ) : getCoinText() === 'USDC' ? (
                            <Image source={usdcLogo} style={styles.coinIcon} />
                        ) : getCoinText() === 'USDG' ? (
                            <Image source={usdgLogo} style={styles.coinIcon} />
                        ) : (
                            <Blurred3DBadge
                                symbol={getCoinText()}
                                src={record.iconUrl}
                                containerSize={getScaledSize(32)}
                                size={getScaledSize(32)}
                                circular
                            />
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
                            {truncateDecimalTrimZero(record.amount, 6, true)} {getCoinText()}
                        </AppText>

                        <View className="flex-row items-center" style={proportStyles.gap4}>
                            {status?.type && (
                                <TransactionStatusIcon
                                    type={status.type}
                                    size={iconSize14}
                                    color={status.color}
                                />
                            )}

                            <AppText
                                fontFamily="medium"
                                style={[proportStyles.fs14, { color: status.color }]}
                                className="font-[500]"
                                useFontForAllLanguages
                            >
                                {status.text}
                            </AppText>
                        </View>

                        {showNotArrivedAndAgain ? (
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
                                        {
                                            color: jsTheme[theme].colorTextWarning,
                                        },
                                    ]}
                                >
                                    {
                                        isInternalTransfer
                                            ? t('internal_transfer_not_arrived_title')
                                            : t('stonks_withdraw_not_arrived_title')
                                    }
                                </AppText>
                            </Pressable>
                        ) : null}
                    </View>
                </View>

                {infoBlock()}
            </View>

            {showNotArrivedAndAgain ? (
                <View className="justify-end flex-1">
                    <Pressable
                        activeOpacity={0.9}
                        className="items-center justify-center rounded-full"
                        style={{
                            ...proportStyles.mt24,
                            ...proportStyles.h48,
                            backgroundColor: isInternalTransfer
                                ? jsTheme[theme].colorText
                                : jsTheme[theme].colorTextGreen,
                        }}
                        onPress={() =>
                            navigation.navigate('SelectAssetScreen', {
                                type: 'send',
                                ...(isInternalTransfer ? { preferInternalTransfer: true } : {}),
                            })
                        }
                    >
                        <AppText
                            fontFamily="medium"
                            className="font-[600]"
                            style={[
                                proportStyles.fs16,
                                {
                                    color: isInternalTransfer
                                        ? jsTheme[theme].bgColor
                                        : jsTheme[theme].colorTextBlack,
                                },
                            ]}
                        >
                            {isInternalTransfer
                                ? t('internal_transfer_again')
                                : t('stonks_submit_another')}
                        </AppText>
                    </Pressable>
                </View>
            ) : null}

            <BottomCard
                ref={bottomRef}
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
                        {isInternalTransfer
                            ? t('internal_transfer_not_arrived_title')
                            : t('stonks_withdraw_not_arrived_title')}
                    </AppText>
                    <AppText
                        fontFamily="medium"
                        className="font-[400] text-[--color-text]"
                        style={proportStyles.fs14}
                    >
                        {isInternalTransfer
                            ? t('internal_transfer_not_arrived_desc')
                            : t('stonks_withdraw_not_arrived_desc')}
                    </AppText>
                </View>
            </BottomCard>
        </View>
    )
}

const styles = {
    infoBlockCard: {
        ...proportStyles.br8,
        ...proportStyles.gap20,
        ...proportStyles.pv16,
    },
    labelText: {
        flexShrink: 0,
        maxWidth: '35%',
    },
    valueWrap: {
        flex: 1,
        minWidth: 0,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        ...proportStyles.gap8,
    },
    valueText: {
        flexShrink: 1,
    },
    coinIconWrap: {
        ...proportStyles.w32,
        ...proportStyles.h32,
        ...proportStyles.br32,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
    },
    coinIcon: { ...proportStyles.w32, ...proportStyles.h32, ...proportStyles.br32 },
    amountBlockGap: { ...proportStyles.gap6 },
    bottomCardContent: { ...proportStyles.gap16, ...proportStyles.pt10 },
}

// eth : https://etherscan.io/
// bsc : https://bscscan.com/
// base : https://basescan.org/
// sol : https://explorer.solana.com/
// tron : https://tronscan.org/#/
