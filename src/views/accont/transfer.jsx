import React, { useState, useLayoutEffect, useCallback, useRef, useMemo, useEffect } from 'react'
import {
    View,
    Text,
    TouchableOpacity,
    TouchableWithoutFeedback,
    Keyboard,
    Image,
    StyleSheet,
    Pressable,
} from 'react-native'
import Icon from '@/components/Icon'
import {
    submitTransferInfo,
    xcardUserTransferQuota,
    getTransferInfo,
    xcardTransferFee,
} from '@/api/xcard'
import { HistoryIcon } from '@/assets/icon'
import dayjs from 'dayjs'
import { useToast } from '@/hooks/useToast.jsx'
import { useTranslation } from 'react-i18next'
import BigNumber from 'bignumber.js'
import { truncateDecimalTrimZero } from '@/utils/utils'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import { useFocusEffect } from '@react-navigation/core'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { scale, verticalScale } from '@/utils/size-matters'

import Button from '@/components/Button'
import { useForm } from 'react-hook-form'
import FormField from '@/components/FormField.jsx'

const ACCOUNT_TYPES = {
    FUNDING: 3, // 资金账户
    TRADING: 1, // 交易账户
    XCARD: 5, // X Card账户
}

export default function Transfer({ route, navigation }) {
    const [transferInfo, setTransferInfo] = useState({}) // 划转信息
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
    const ALL_ACCOUNT_OPTIONS = [
        { label: t('xcard_funding_account'), value: ACCOUNT_TYPES.FUNDING },
        { label: t('account_asset_trading_account'), value: ACCOUNT_TYPES.TRADING },
        // { label: t('account_asset_xcard_account'), value: ACCOUNT_TYPES.XCARD },
    ]
    const [fromAccount, setFromAccount] = useState(ALL_ACCOUNT_OPTIONS[0])
    const [toAccount, setToAccount] = useState(ALL_ACCOUNT_OPTIONS[1])
    const [showFromAccount, setShowFromAccount] = useState(false)
    const [showToAccount, setShowToAccount] = useState(false)

    const [isPayPassword, setIsPayPassword] = useState(false)

    // 免费额度data
    const [freeQuota, setFreeQuota] = useState(null)
    const [feeData, setFeeData] = useState({
        estimatedFee: 0,
        actualToAmt: 0,
    })

    const [loading, setLoading] = useState(false)
    const insets = useSafeAreaInsets()

    useLayoutEffect(() => {
        navigation.setOptions({
            headerRight: () => (
                <TouchableOpacity
                    onPress={() => {
                        navigation.navigate('TransferRecord')
                    }}
                    style={{
                        paddingTop: verticalScale(5),
                        paddingLeft: scale(8),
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
            setFromAccount(ALL_ACCOUNT_OPTIONS.find((item) => item.value === ACCOUNT_TYPES.FUNDING))
        }
        return ALL_ACCOUNT_OPTIONS.filter((item) => item.value !== toAccount.value)
    }, [toAccount])

    const selectToAccountType = useMemo(() => {
        if (
            fromAccount.value === ACCOUNT_TYPES.XCARD ||
            fromAccount.value === ACCOUNT_TYPES.TRADING
        ) {
            setToAccount(ALL_ACCOUNT_OPTIONS.find((item) => item.value === ACCOUNT_TYPES.FUNDING))
        }
        return ALL_ACCOUNT_OPTIONS.filter((item) => item.value !== fromAccount.value)
    }, [fromAccount])

    useFocusEffect(
        useCallback(() => {
            getTransferInfo()
                .then((res) => {
                    setTransferInfo(res.data)
                })
                .catch((err) => {
                    console.log('获取划转信息失败', err)
                })
            setValue('transferAmount', '')
        }, []),
    )

    useEffect(() => {
        if (!transferAmount) {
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
                    transferAmt: transferAmount,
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
        // 这里到时候还要在添加一种状态  账户余额:  交易余额 transferInfo.tradeAcctBal x card余额 transferInfo.xcardBal
        if (transferAmount && new BigNumber(transferAmount).isLessThan(5)) {
            return {
                message: t('account_asset_transfer_min_amount').replace('{num}', '5'),
                show: true,
            }
        } else if (
            fromAccount.value === ACCOUNT_TYPES.FUNDING &&
            Number(transferAmount) > Number(transferInfo?.fundAcctBal)
        ) {
            return {
                message:
                    t('xcard_funding_account') + t('commonall_modal_text_insufficient_balance'),
                show: true,
            }
        } else if (
            fromAccount.value === ACCOUNT_TYPES.TRADING &&
            Number(transferAmount) > Number(transferInfo?.tradeAcctBal)
        ) {
            return {
                message:
                    t('account_asset_trading_account') +
                    t('commonall_modal_text_insufficient_balance'),
                show: true,
            }
        } else if (
            fromAccount.value === ACCOUNT_TYPES.XCARD &&
            Number(transferAmount) > Number(transferInfo?.xcardAcctBal)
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

    const onClickAll = useCallback(() => {
        if (fromAccount.value === ACCOUNT_TYPES.TRADING) {
            setValue(
                'transferAmount',
                truncateDecimalTrimZero(Number(transferInfo?.tradeAcctBal), 2),
            )
        }
        if (fromAccount.value === ACCOUNT_TYPES.FUNDING) {
            setValue(
                'transferAmount',
                truncateDecimalTrimZero(Number(transferInfo?.fundAcctBal), 2),
            )
        }
    }, [fromAccount, transferInfo, setValue])

    // 显示余额
    const showBanlance = useMemo(() => {
        if (fromAccount.value === ACCOUNT_TYPES.TRADING) {
            return truncateDecimalTrimZero(Number(transferInfo?.tradeAcctBal), 2)
        }
        if (fromAccount.value === ACCOUNT_TYPES.FUNDING) {
            return truncateDecimalTrimZero(Number(transferInfo?.fundAcctBal), 2)
        }
    }, [fromAccount, transferInfo])

    const onSubmit = useCallback(
        ({ twoFACode, tradePwd }) => {
            // tips : 点击提交前会先输入交易密码  通过之后再进行划转
            let params = {
                fromType: fromAccount.value,
                toType: toAccount.value,
                transferAmt: transferAmount,
                // twoFACode,
                // tradePwd,
            }
            console.log('[ params ] >')
            // setTransferState(true)
            submitTransferInfo(params)
                .then((res) => {
                    console.log('划转》》》》》》》》》》[ res ] >', res)
                    if (res.extra.code == 0) {
                        // setTransferState(true)
                        console.log('222222222222222222222')
                        let param = {
                            applyTime: dayjs().valueOf(),
                            fromAcctType: fromAccount.value,
                            status: 1,
                            toAcctType: toAccount.value,
                            toAmt: truncateDecimalTrimZero(feeData.actualToAmt, 2),
                            // transferAmount &&
                            // truncateDecimalTrimZero(
                            //     Number(transferAmount) - calcTransferFree(transferAmount),
                            //     2
                            // ),
                        }
                        navigation.navigate('TransferState', param)
                    } else {
                        toast.show({
                            message: res.extra.msg,
                            type: 'error',
                            duration: 2000,
                            position: 'top',
                            offset: -80,
                            // offset: 80,
                        })
                    }
                })
                .catch((err) => {})
        },
        [fromAccount, toAccount, transferAmount, feeData, navigation, toast],
    )

    return (
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
            <View className="flex-1 flex-col justify-between px-[20px]">
                <View className="flex flex-col gap-[20px]">
                <View className="relative flex w-full flex-col gap-[12px]">
                    <View className="select-none rounded-[8px] border border-[--color-border-line] px-[16px] py-[12px]">
                        <View
                            className="flex flex-row items-center justify-between"
                            // onPress={() => setShowFromAccount(true)}
                        >
                            <View>
                                <Text className="text-[12px] font-[400] text-[--color-text-weak]">
                                    {t('account_asset_from')}
                                </Text>
                                <Text className="text-[16px] font-[500] text-[--color-text]">
                                    {fromAccount.label}
                                </Text>
                            </View>
                        </View>
                    </View>

                    <View className="select-none rounded-[8px] border border-[--color-border-line] bg-[--color-bg] px-[16px] py-[12px]">
                        <View
                            className="flex flex-row items-center justify-between"
                            // onPress={() => setShowToAccount(true)}
                        >
                            <View>
                                <Text className="text-[12px] font-[400] text-[--color-text-weak]">
                                    {t('account_asset_to')}
                                </Text>
                                <Text className="text-[16px] font-[500] text-[--color-text]">
                                    {toAccount.label}
                                </Text>
                            </View>
                        </View>
                    </View>
                    <Pressable
                        onPress={() => {
                            setFromAccount(toAccount)
                            setToAccount(fromAccount)
                        }}
                        style={{
                            width: scale(36),
                            height: scale(36),
                        }}
                        className="absolute left-1/2 top-[50%] flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[--color-text]"
                    >
                        <Icon
                            icon="&#xe605;"
                            style={{
                                transform: [{ rotate: '90deg' }],
                                color: jsTheme[theme].bgColor,
                            }}
                            size={scale(24)}
                            // className="text-[--bg-color]"
                        ></Icon>
                    </Pressable>
                </View>

                <View className="flex flex-col gap-[8px]">
                    <Text className="text-[12px] font-[400] text-[--color-text-weak]">
                        {t('account_asset_transfer') + t('commonall_enterfield_text_amount_ccy')}
                    </Text>

                    <View className="flex flex-col gap-[12px]">
                        <View>
                            <FormField
                                name="transferAmount"
                                control={control}
                                rules={{
                                    validate: (value) =>
                                        !value ||
                                        /^\d{0,12}(\.\d{0,2})?$/.test(value) ||
                                        t('account_asset_enter_transfer_amount').replace(
                                            '{num}',
                                            5,
                                        ),
                                }}
                                placeholder={t('account_asset_enter_transfer_amount').replace(
                                    '{num}',
                                    5,
                                )}
                                keyboardType="numeric"
                                errors={errors}
                                focusedField={amountInputFocused}
                                onFocus={setAmountInputFocused}
                                onBlur={() => setAmountInputFocused(null)}
                                rightSlot={
                                    <Pressable
                                        className="flex flex-row items-center gap-[8px]"
                                        onPress={onClickAll}
                                    >
                                        <Text className="text-[14px] font-[500] text-[--color-text]">
                                            USD
                                        </Text>
                                        <Text
                                            style={{ color: jsTheme[theme].colorTextGreen }}
                                            className="text-[14px] font-[400] text-[--color-text-green]"
                                        >
                                            {t('commonall_column_tab_all')}
                                        </Text>
                                    </Pressable>
                                }
                            />
                            {/* 错误提示（余额、最小金额等） */}
                            {watchState().show && (
                                <Text className="text-[12px] font-[400] text-[--color-text-error]">
                                    {watchState().message}
                                </Text>
                            )}
                        </View>

                        {/* 余额 */}
                        <Text className="text-[12px] font-[400] text-[--color-text-weak]">
                            {t('available')}: {showBanlance} USD
                        </Text>

                        {/* 免费额度 */}
                        <View className="flex flex-row items-center justify-between">
                            <Text className="text-[12px] font-[400] text-[--color-text-weak]">
                                {t('fee_free_quota')}
                            </Text>
                            <Text className="text-[12px] font-[400] text-[--color-text-weak]">
                                {truncateDecimalTrimZero(transferInfo?.freeTransferQuota || 0, 2)}{' '}
                                USD
                            </Text>
                        </View>

                        {/* 手续费 */}
                        <View className="flex flex-row items-center justify-between">
                            <Text className="text-[12px] font-[400] text-[--color-text-weak]">
                                {t('account_asset_estimated_fee')}
                            </Text>
                            <Text className="text-[12px] font-[500] text-[--color-text-weak]">
                                {truncateDecimalTrimZero(feeData.estimatedFee, 2)} USD
                            </Text>
                        </View>

                        {/* 实际到账 */}
                        <View className="flex flex-row items-center justify-between">
                            <Text className="text-[12px] font-[400] text-[--color-text-weak]">
                                {t('account_asset_actual_arrival')}
                            </Text>
                            <Text className="text-[14px] font-[500] text-[--color-text]">
                                {truncateDecimalTrimZero(feeData.actualToAmt, 2)} USD
                            </Text>
                        </View>
                    </View>
                </View>
            </View>
            <View style={{ paddingBottom: verticalScale(30) + insets.bottom }}>
                <Button
                    // onClick={() => setIsPayPassword(true)}
                    onPress={onSubmit}
                    isDisabled={!transferAmount || watchState().show}
                    borderRadius={scale(8)}
                    style={{ backgroundColor: `${theme == 'dark' ? '#bcff2f' : '#000000'}` }}
                    fontColor={`${theme == 'dark' ? '#000' : '#fff'}`}
                    title={t('ok_component_okline_common_confirm') + t('account_asset_transfer')}
                ></Button>
            </View>
            </View>
        </TouchableWithoutFeedback>
    )
}
