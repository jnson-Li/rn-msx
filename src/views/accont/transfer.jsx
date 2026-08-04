import React, { useState, useLayoutEffect, useCallback, useRef, useMemo, useEffect } from 'react'
import {
    View,
    TouchableOpacity,
    TouchableWithoutFeedback,
    Keyboard,
    Image,
    StyleSheet,
    Pressable,
} from 'react-native'
import AppText from '@/components/AppText'
import Icon from '@/components/Icon'
import {
    submitTransferInfo,
    xcardUserTransferQuota,
    getTransferInfo,
    xcardTransferFee,
} from '@/api/xcard'
import { getTrialFundSummary, getStockContractPositions } from '@/api/contract'
import { HistoryIcon } from '@/assets/icon'
import dayjs from 'dayjs'
import { useToast } from '@/hooks/useToast.jsx'
import { useTranslation } from 'react-i18next'
import BigNumber from 'bignumber.js'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import { useFocusEffect } from '@react-navigation/core'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { proportStyles } from '@/styles/proportStyles'
import AppButton from '@/components/AppButton'
import { proportionalFontScale, ps, proportionalVerticalScale } from '@/utils/size-matters'
import {
    truncateDecimalTrimZero,
    formatNumberWithCommasFixed2,
    truncateDecimals2,
    formatDecimalInput,
} from '@/utils/utils'

import Button from '@/components/Button'
import { useForm } from 'react-hook-form'
import FormField from '@/components/FormField.jsx'
import TransferTrialFundTipsSheet from '@/views/accont/components/TransferTrialFundTipsSheet'
import TransferTrialFundTipsBanner from '@/views/accont/components/TransferTrialFundTipsBanner'

/** 划转输入：去掉千分位逗号，保证接口与 Number/BigNumber 解析一致 */
function normalizeTransferAmountInput(raw) {
    return String(raw ?? '')
        .replace(/,/g, '')
        .trim()
}

const ACCOUNT_TYPES = {
    FUNDING: 3, // 资金账户
    TRADING: 1, // 交易账户
    XCARD: 5, // X Card账户
} 

/** 路由入参：navigate('Transfer', { fromType, toType })，取值同 ACCOUNT_TYPES；不传则默认 资金→交易 */

export default function Transfer({ route, navigation }) {
    const [transferInfo, setTransferInfo] = useState({}) // 划转信息
    const [trialFundSummary, setTrialFundSummary] = useState(null) // 体验金汇总
    const [trialFundTipsOpen, setTrialFundTipsOpen] = useState(false)
    const [amountInputFocused, setAmountInputFocused] = useState(null)
    const theme = useSelector((state) => state.user.theme)
    const {
        control,
        watch,
        setValue,
        formState: { errors },
    } = useForm({
        defaultValues: { transferAmount: '' },
        mode: 'onChange',
    })
    const transferAmount = watch('transferAmount')
    const { t } = useTranslation()
    const toast = useToast()
    const accountOptions = useMemo(
        () => [
            { label: t('xcard_funding_account'), value: ACCOUNT_TYPES.FUNDING },
            { label: t('account_asset_trading_account'), value: ACCOUNT_TYPES.TRADING },
            // { label: t('account_asset_xcard_account'), value: ACCOUNT_TYPES.XCARD },
        ],
        [t],
    )
    const [fromAccount, setFromAccount] = useState(accountOptions[0])
    const [toAccount, setToAccount] = useState(accountOptions[1])
    const [showFromAccount, setShowFromAccount] = useState(false)
    const [showToAccount, setShowToAccount] = useState(false)

    const [isPayPassword, setIsPayPassword] = useState(false)

    // const [hasTrialFundPosition, setHasTrialFundPosition] = useState(false)

    // 免费额度data
    const [freeQuota, setFreeQuota] = useState(null)
    const [feeData, setFeeData] = useState({
        estimatedFee: 0,
        actualToAmt: 0,
    })

    const [loading, setLoading] = useState(false)
    /** 确定划转：防止连点重复请求（ref 同步挡并发，state 用于禁用按钮） */
    const [submitLocked, setSubmitLocked] = useState(false)
    const submitInFlightRef = useRef(false)
    const insets = useSafeAreaInsets()

    useLayoutEffect(() => {
        navigation.setOptions({
            headerRight: () => (
                <TouchableOpacity
                    onPress={() => {
                        navigation.navigate('TransferRecord')
                    }}
                    style={{
                        ...proportStyles.pt5,
                        ...proportStyles.pl8,
                        justifyContent: 'center',
                        alignItems: 'center',
                    }}
                >
                    <HistoryIcon />
                </TouchableOpacity>
            ),
        })
    }, [navigation, t])

    const selectFromAccountType = useMemo(() => {
        if (toAccount.value === ACCOUNT_TYPES.XCARD || toAccount.value === ACCOUNT_TYPES.TRADING) {
            setFromAccount(accountOptions.find((item) => item.value === ACCOUNT_TYPES.FUNDING))
        }
        return accountOptions.filter((item) => item.value !== toAccount.value)
    }, [toAccount, accountOptions])

    const selectToAccountType = useMemo(() => {
        if (
            fromAccount.value === ACCOUNT_TYPES.XCARD ||
            fromAccount.value === ACCOUNT_TYPES.TRADING
        ) {
            setToAccount(accountOptions.find((item) => item.value === ACCOUNT_TYPES.FUNDING))
        }
        return accountOptions.filter((item) => item.value !== fromAccount.value)
    }, [fromAccount, accountOptions])

    useFocusEffect(
        useCallback(() => {
            const fromType = route.params?.fromType
            const toType = route.params?.toType
            if (typeof fromType === 'number' && typeof toType === 'number' && fromType !== toType) {
                const fromOpt = accountOptions.find((o) => o.value === fromType)
                const toOpt = accountOptions.find((o) => o.value === toType)
                if (fromOpt && toOpt) {
                    setFromAccount(fromOpt)
                    setToAccount(toOpt)
                }
            } else {
                setFromAccount(accountOptions[0])
                setToAccount(accountOptions[1])
            }
            getTransferInfo()
                .then((res) => {
                    setTransferInfo(res.data)
                })
                .catch((err) => {
                    console.log('获取划转信息失败', err)
                })
            getTrialFundSummary()
                .then((res) => {
                    if (res.extra?.code === 0) {
                        setTrialFundSummary(res.data ?? {})
                    } else {
                        setTrialFundSummary(null)
                    }
                })
                .catch((err) => {
                    setTrialFundSummary(null)
                })
            // getStockContractPositions({ page: 1, pageSize: 100 })
            //     .then((res) => {
            //         if (res.extra?.code === 0) {
            //             const positions = res.data?.posList ?? []
            //             const isHasTrialFundPosition = positions.some((item) => !!item.isTrialFundPosition)
            //             setHasTrialFundPosition(isHasTrialFundPosition)
            //         }
            //     })
            //     .catch((err) => {
            //         console.log('获取体验金仓位失败', err)
            //         setHasTrialFundPosition(false)
            //     })
            setValue('transferAmount', '')
        }, [route.params?.fromType, route.params?.toType, setValue, accountOptions]),
    )

    useEffect(() => {
        const amt = normalizeTransferAmountInput(transferAmount)
        if (!amt) {
            setFeeData({
                estimatedFee: 0,
                actualToAmt: 0,
            })
            return
        }

        const timer = setTimeout(async () => {
            try {
                setLoading(true)

                const res = await xcardTransferFee({
                    fromType: fromAccount.value,
                    toType: toAccount.value,
                    transferAmt: amt,
                })

                if (res.extra.code === 0) {
                    setFeeData(res.data)
                }
            } catch (error) {
                console.log('计算预计手续费失败', error)
            } finally {
                setLoading(false)
            }
        }, 500) // 500ms 防抖

        return () => clearTimeout(timer)
    }, [transferAmount, fromAccount, toAccount])

    const watchState = useCallback(() => {
        const amt = normalizeTransferAmountInput(transferAmount)
        // 这里到时候还要在添加一种状态  账户余额:  交易余额 transferInfo.tradeAcctBal x card余额 transferInfo.xcardBal
        if (amt && new BigNumber(amt).isLessThan(5)) {
            return {
                message: t('account_asset_transfer_min_amount').replace('{num}', '5'),
                show: true,
            }
        } else if (
            fromAccount.value === ACCOUNT_TYPES.FUNDING &&
            Number(amt) > Number(transferInfo?.fundAcctBal)
        ) {
            return {
                message:
                    t('xcard_funding_account') + t('commonall_modal_text_insufficient_balance'),
                show: true,
            }
        } else if (
            fromAccount.value === ACCOUNT_TYPES.TRADING &&
            Number(amt) > Number(transferInfo?.tradeAcctBal)
        ) {
            return {
                message:
                    t('account_asset_trading_account') +
                    t('commonall_modal_text_insufficient_balance'),
                show: true,
            }
        } else if (
            fromAccount.value === ACCOUNT_TYPES.XCARD &&
            Number(amt) > Number(transferInfo?.xcardAcctBal)
        ) {
            return {
                message:
                    t('account_asset_xcard_account') +
                    t('commonall_modal_text_insufficient_balance'),
                show: true,
            }
        } else {
            return {
                message: '',
                show: false,
            }
        }
    }, [transferAmount, fromAccount, transferInfo])

    // 重置 待处理
    useEffect(() => {
        setValue('transferAmount', '')
    }, [fromAccount, toAccount, setValue])

    const availableTransferBalance = useMemo(() => {
        let rawBalance

        if (fromAccount.value === ACCOUNT_TYPES.TRADING) {
            rawBalance = transferInfo?.tradeAcctBal
        }

        if (fromAccount.value === ACCOUNT_TYPES.FUNDING) {
            rawBalance = transferInfo?.fundAcctBal
        }

        const numericBalance = Number(rawBalance)
        return Number.isFinite(numericBalance) ? numericBalance : null
    }, [fromAccount, transferInfo])

    const onClickAll = useCallback(() => {
        if (availableTransferBalance === null) {
            setValue('transferAmount', '')
            return
        }

        setValue('transferAmount', truncateDecimals2(availableTransferBalance, 2))
    }, [availableTransferBalance, setValue])

    // 显示余额
    const showBanlance = useMemo(() => {
        return formatNumberWithCommasFixed2(availableTransferBalance, '0.00')
    }, [availableTransferBalance])

    const remainingTrialFund = useMemo(() => {
        const value = Number(trialFundSummary?.remainingTrialFund)
        return Number.isFinite(value) && value > 0 ? value : 0
    }, [trialFundSummary])

    /** 交易账户 → 资金账户，且体验金不为 0 时需弹温馨提示 */
    const shouldShowTrialFundTips = useMemo(() => {
        return (
            fromAccount.value === ACCOUNT_TYPES.TRADING &&
            toAccount.value === ACCOUNT_TYPES.FUNDING &&
            remainingTrialFund > 0
        )
    }, [fromAccount, toAccount, remainingTrialFund])

    // const shouldShowTrialFundPositionTips = useMemo(() => {
    //     return (
    //         fromAccount.value === ACCOUNT_TYPES.TRADING &&
    //         toAccount.value === ACCOUNT_TYPES.FUNDING &&
    //         hasTrialFundPosition
    //     )
    // }, [fromAccount, toAccount, hasTrialFundPosition])

    const executeTransfer = useCallback(() => {
        if (submitInFlightRef.current) return
        const amt = normalizeTransferAmountInput(transferAmount)
        if (!amt) return

        submitInFlightRef.current = true
        setSubmitLocked(true)

        const params = {
            fromType: fromAccount.value,
            toType: toAccount.value,
            transferAmt: amt,
        }
        submitTransferInfo(params)
            .then((res) => {
                if (res.extra.code == 0) {
                    let param = {
                        applyTime: dayjs().valueOf(),
                        fromAcctType: fromAccount.value,
                        status: 1,
                        toAcctType: toAccount.value,
                        toAmt: truncateDecimalTrimZero(res.data.toAmt, 2),
                    }
                    navigation.navigate('TransferState', param)
                } else {
                    toast.show({
                        message: res.extra.msg,
                        type: 'error',
                        duration: 2000,
                        position: 'top',
                        offset: -80,
                    })
                }
            })
            .catch(() => {})
            .finally(() => {
                submitInFlightRef.current = false
                setSubmitLocked(false)
            })
    }, [fromAccount, toAccount, transferAmount, navigation, toast])

    const handleTransferPress = useCallback(() => {
        if (shouldShowTrialFundTips) {
            setTrialFundTipsOpen(true)
            return
        }
        executeTransfer()
    }, [shouldShowTrialFundTips, executeTransfer])

    const handleTrialFundTipsConfirm = useCallback(() => {
        setTrialFundTipsOpen(false)
        executeTransfer()
    }, [executeTransfer])

    return (
        <View className="flex-1">
            <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
                <View
                    className="flex-col justify-between flex-1"
                    style={[proportStyles.ph20, proportStyles.pt10]}
                >
                    <View className="flex flex-col" style={proportStyles.gap20}>
                        {/* {shouldShowTrialFundPositionTips && <TransferTrialFundTipsBanner />} */}
                        <View 
                            className="relative flex flex-col w-full" 
                            style={[
                                proportStyles.gap12,
                                // shouldShowTrialFundPositionTips ? { marginTop: -proportStyles.mt20.marginTop } : {}
                            ]}
                        >
                                <View
                                    className="select-none border border-[--color-border-line]"
                                    style={[proportStyles.br8, proportStyles.ph16, proportStyles.pv12]}
                                >
                                    <View
                                        className="flex flex-row items-center justify-between"
                                        // onPress={() => setShowFromAccount(true)}
                                    >
                                        <View>
                                            <AppText
                                                fontFamily="medium"
                                                className="font-[400] text-[--color-text-weak]"
                                                style={proportStyles.fs12}
                                            >
                                                {t('account_asset_from')}
                                            </AppText>
                                            <AppText
                                                fontFamily="medium"
                                                className="font-[500] text-[--color-text]"
                                                style={proportStyles.fs16}
                                            >
                                                {fromAccount.label}
                                            </AppText>
                                        </View>
                                    </View>
                                </View>

                                <View
                                    className="select-none border border-[--color-border-line] bg-[--color-bg]"
                                    style={[proportStyles.br8, proportStyles.ph16, proportStyles.pv12]}
                                >
                                    <View
                                        className="flex flex-row items-center justify-between"
                                        // onPress={() => setShowToAccount(true)}
                                    >
                                        <View>
                                            <AppText
                                                fontFamily="medium"
                                                className="font-[400] text-[--color-text-weak]"
                                                style={proportStyles.fs12}
                                            >
                                                {t('account_asset_to')}
                                            </AppText>
                                            <AppText
                                                fontFamily="medium"
                                                className="font-[500] text-[--color-text]"
                                                style={proportStyles.fs16}
                                            >
                                                {toAccount.label}
                                            </AppText>
                                        </View>
                                    </View>
                                </View>
                                <Pressable
                                    onPress={() => {
                                        setFromAccount(toAccount)
                                        setToAccount(fromAccount)
                                    }}
                                    style={[proportStyles.w36, proportStyles.h36]}
                                    className="absolute left-1/2 top-[50%] flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[--color-text]"
                                >
                                    <Icon
                                        icon="&#xe605;"
                                        style={{
                                            transform: [{ rotate: '90deg' }],
                                            color: jsTheme[theme].bgColor,
                                        }}
                                        size={proportStyles.w24.width}
                                        // className="text-[--bg-color]"
                                    ></Icon>
                                </Pressable>
                            </View>

                            <View className="flex flex-col" style={proportStyles.gap8}>
                                <AppText
                                    fontFamily="medium"
                                    className="font-[400] text-[--color-text-weak]"
                                    style={proportStyles.fs12}
                                >
                                    {t('account_asset_transfer') +
                                        t('commonall_enterfield_text_amount_ccy')}
                                </AppText>

                                <View className="flex flex-col" style={proportStyles.gap12}>
                                    <View>
                                        <FormField
                                            name="transferAmount"
                                            control={control}
                                            rules={{
                                                validate: (value) => {
                                                    const v = normalizeTransferAmountInput(value)
                                                    return (
                                                        !v ||
                                                        /^\d{0,12}(\.\d{0,2})?$/.test(v) ||
                                                        t(
                                                            'account_asset_transfer_amount_decimal_limit',
                                                        ).replace('{num}', '2')
                                                    )
                                                },
                                            }}
                                            placeholder={t(
                                                'account_asset_enter_transfer_amount',
                                            ).replace('{num}', '5.00')}
                                            keyboardType="numeric"
                                            formatValue={(text) => formatDecimalInput(text, 2)}
                                            errors={errors}
                                            focusedField={amountInputFocused}
                                            onFocus={setAmountInputFocused}
                                            onBlur={() => setAmountInputFocused(null)}
                                            rightSlot={
                                                <Pressable
                                                    className="flex flex-row items-center"
                                                    style={proportStyles.gap8}
                                                    onPress={onClickAll}
                                                >
                                                    <AppText
                                                        fontFamily="medium"
                                                        className="font-[500] text-[--color-text]"
                                                        style={proportStyles.fs14}
                                                    >
                                                        USDT
                                                    </AppText>
                                                    <AppText
                                                        fontFamily="medium"
                                                        className="font-[400] text-[--color-text-green-rn]"
                                                        style={[
                                                            proportStyles.fs14,
                                                            // { color: jsTheme[theme].colorTextGreen },
                                                        ]}
                                                    >
                                                        {t('commonall_column_tab_all')}
                                                    </AppText>
                                                </Pressable>
                                            }
                                        />
                                        {/* 错误提示（余额、最小金额等） */}
                                        {watchState().show && (
                                            <AppText
                                                fontFamily="medium"
                                                className="font-[400] text-[--color-text-error]"
                                                style={proportStyles.fs12}
                                            >
                                                {watchState().message}
                                            </AppText>
                                        )}
                                    </View>

                                    {/* 余额 */}
                                    <AppText
                                        fontFamily="medium"
                                        className="font-[400] text-[--color-text-weak]"
                                        style={proportStyles.fs12}
                                        useFontForAllLanguages
                                    >
                                        {t('available')}: {showBanlance} USDT
                                    </AppText>

                                    {/* 免费额度：资金账户→交易账户不展示 */}
                                    {!(
                                        fromAccount.value === ACCOUNT_TYPES.FUNDING &&
                                        toAccount.value === ACCOUNT_TYPES.TRADING
                                    ) && (
                                        <View className="flex flex-row items-center justify-between">
                                            <AppText
                                                fontFamily="medium"
                                                className="font-[400] text-[--color-text-weak]"
                                                style={proportStyles.fs12}
                                                useFontForAllLanguages
                                            >
                                                {t('fee_free_quota')}
                                            </AppText>
                                            <AppText
                                                fontFamily="medium"
                                                className="font-[400] text-[--color-text-weak]"
                                                style={proportStyles.fs12}
                                                useFontForAllLanguages
                                            >
                                                {formatNumberWithCommasFixed2(
                                                    transferInfo?.freeTransferQuota,
                                                    '0.00',
                                                )}{' '}
                                                USDT
                                            </AppText>
                                        </View>
                                    )}

                                    {/* 手续费 */}
                                    <View className="flex flex-row items-center justify-between">
                                        <AppText
                                            fontFamily="medium"
                                            className="font-[400] text-[--color-text-weak]"
                                            style={proportStyles.fs12}
                                        >
                                            {t('account_asset_estimated_fee')}
                                        </AppText>
                                        <AppText
                                            fontFamily="medium"
                                            className="font-[500] text-[--color-text-weak]"
                                            style={proportStyles.fs12}
                                            useFontForAllLanguages
                                        >
                                            {formatNumberWithCommasFixed2(feeData.estimatedFee, '0.00')}{' '}
                                            USDT
                                        </AppText>
                                    </View>

                                    {/* 实际到账 */}
                                    <View className="flex flex-row items-center justify-between">
                                        <AppText
                                            fontFamily="medium"
                                            className="font-[400] text-[--color-text-weak]"
                                            style={proportStyles.fs12}
                                        >
                                            {t('account_asset_actual_arrival')}
                                        </AppText>
                                        <AppText
                                            fontFamily="medium"
                                            className="font-[500] text-[--color-text]"
                                            style={proportStyles.fs14}
                                            useFontForAllLanguages
                                        >
                                            {formatNumberWithCommasFixed2(feeData.actualToAmt, '0.00')}{' '}
                                            USDT
                                        </AppText>
                                    </View>
                                </View>
                            </View>
                        </View>
                        <View
                            style={{ paddingBottom: proportStyles.pb30.paddingBottom + insets.bottom }}
                        >
                            {/* <Button
                            // onClick={() => setIsPayPassword(true)}
                            onPress={onSubmit}
                            isDisabled={!transferAmount || watchState().show}
                            borderRadius={proportStyles.br8.borderRadius}
                            style={{
                                backgroundColor: `${theme == 'dark' ? '#bcff2f' : '#000000'}`,
                                borderRadius: 22,
                            }}
                            fontColor={`${theme == 'dark' ? '#000' : '#fff'}`}
                            title={
                                t('ok_component_okline_common_confirm') + t('account_asset_transfer')
                            }
                        ></Button> */}

                        <AppButton
                            className="rounded-full"
                            style={styles.authButton}
                            textStyle={styles.authButtonText}
                            textClassName="font-semibold"
                            disabled={!transferAmount || watchState().show || submitLocked}
                            onPress={handleTransferPress}
                            type="withdraw"
                        >
                            {t('ok_component_okline_common_confirm') + t('account_asset_transfer')}
                        </AppButton>
                    </View>
                </View>
            </TouchableWithoutFeedback>
            <TransferTrialFundTipsSheet
                open={trialFundTipsOpen}
                onClose={() => setTrialFundTipsOpen(false)}
                onConfirm={handleTrialFundTipsConfirm}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    authButton: {
        height: proportionalVerticalScale(44),
    },
    authButtonText: {
        fontSize: proportionalFontScale(16),
    },
})
