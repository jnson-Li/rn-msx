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
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { HistoryIcon, DownArrow, Tips, CloseIcon, SuccessIcon2, ScanIcon } from '@/assets/icon'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import { useSelector } from 'react-redux'
import BottomCard from '@/components/BottomCard'
import { useForm } from 'react-hook-form'
import FormField from '@/components/FormField.jsx'
import { PublicKey } from '@solana/web3.js'
import Button from '@/components/Button'
import ModalAlert from '@/components/ModalAlert'
import { stockWithdraw } from '@/api/us-trade.js'
import { getUserType } from '@/api/auth'
import { truncateDecimalTrimZero } from '@/utils/utils'
import {
    Modal,
    ModalBackdrop,
    ModalContent,
    ModalCloseButton,
    ModalHeader,
    ModalBody,
    ModalFooter,
} from '@/components/ui/modal'
import {
    Button as GUIButton,
    ButtonText,
    ButtonSpinner,
    ButtonIcon,
    ButtonGroup,
} from '@/components/ui/button'
import VerificationCodeInput from '@/components/VerificationCodeInput'
import { Heading } from '@/components/ui/heading'
import { Icon as GUIcon } from '@/components/ui/icon'
import { useToast } from '@/hooks/useToast.jsx'
import { useFocusEffect, useIsFocused } from '@react-navigation/core'
import { scale, verticalScale } from '@/utils/size-matters'

export default function withdrawalScreen({ route, navigation }) {
    const { theme, userInfo } = useSelector((state) => state.user)
    const [visible, setVisible] = useState(false)
    // 输入框聚焦状态
    const [addressInputFocused, setAddressInputFocused] = useState(null)
    const [networkInputFocused, setNetworkInputFocused] = useState(null)
    const [amountInputFocused, setAmountInputFocused] = useState(null)
    const [userType, setUserType] = useState(null)
    const [userTypeLoading, setUserTypeLoading] = useState(true)
    const [show2FAModal, setShow2FAModal] = useState(false)
    const [codeError2FA, setCodeError2FA] = useState(false)
    const withdrawalInfo = route.params

    const [selectChain, setSelectChain] = useState(withdrawalInfo.name === 'USDT' ? 0 : 2) //设置选择的链;
    const selectNetworkCardRef = useRef(null)
    const [successPage, setSuccessPage] = useState(false)
    const [code2FA, setCode2FA] = useState('')
    const [step2Loading, setStep2Loading] = useState(false)
    const toast = useToast()
    const isFocused = useIsFocused()
    const insets = useSafeAreaInsets()

    const {
        control,
        handleSubmit,
        formState: { errors },
        watch,
        reset,
        getValues,
        setValue,
        trigger,
    } = useForm({
        defaultValues: {
            address: '',
            network: '',
            amount: '',
        },
        mode: 'onChange', // onChange onBlur
    })
    const { t } = useTranslation()

    // 设置导航栏
    useLayoutEffect(() => {
        navigation.setOptions({
            title: t('account_asset_withdraw') + ' ' + withdrawalInfo.name,
            headerRight: () => (
                <Pressable
                    onPress={() => {
                        // navigation.navigate('HistoryPop', {
                        //     name: t('stonks_receive_history'),
                        //     type: 'send',
                        // })
                        navigation.navigate('WithdrawalRecord')
                    }}
                    style={{
                        paddingTop: verticalScale(5),
                        paddingLeft: scale(8),
                        justifyContent: 'center',
                        alignItems: 'center',
                    }}
                >
                    <HistoryIcon />
                </Pressable>
            ),
        })
        // 选择非USDT的时候,默认BASE链
        setValue(
            'network',
            symboyType(withdrawalInfo.name).isdisable
                ? selectNetwork[2].name
                : selectNetwork[selectChain].name,
        )
        console.log('withdrawalInfo', withdrawalInfo)
    }, [navigation, withdrawalInfo])

    useEffect(() => {
        const unsubscribe = navigation.addListener('beforeRemove', () => {
            Keyboard.dismiss()
        })
        return unsubscribe
    }, [navigation])

    useEffect(() => {
        let cancelled = false
        setUserTypeLoading(true)
        getUserType({ email: userInfo?.email })
            .then((res) => {
                if (!cancelled) setUserType(res.data?.userType)
            })
            .catch((err) => {
                console.log('获取用户来源失败', err)
            })
            .finally(() => {
                if (!cancelled) setUserTypeLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [isFocused, userInfo?.email])

    /** 可提现余额（数字）；无效则为 NaN */
    const withdrawableBalance = useMemo(() => {
        const raw = withdrawalInfo?.balance
        if (raw === null || raw === undefined || raw === '') return NaN
        const n =
            typeof raw === 'number' ? raw : Number.parseFloat(String(raw).trim().replace(/,/g, ''))
        return Number.isFinite(n) ? n : NaN
    }, [withdrawalInfo?.balance])

    const hasWithdrawableBalance = withdrawableBalance > 0

    /** 接口可能返回数字或字符串，统一成数字再判断 */
    const normalizedUserType = useMemo(() => {
        if (userType == null || userType === '') return null
        const n = Number(userType)
        return Number.isFinite(n) ? n : null
    }, [userType])

    const requires2FACode = normalizedUserType === 2
    const hasResolvedUserType = normalizedUserType === 1 || normalizedUserType === 2

    const FIX_FEE = useMemo(() => {
        // userType 为 2 时手续费 5，为 1 时手续费 0.5  统一手续费 0.5
        return normalizedUserType === 2 ? 5 : 0.5
    }, [normalizedUserType])

    const selectNetwork = useMemo(() => {
        return [
            {
                name: 'SOL (Solana)',
                icon: require('@/assets/images/chain-logo/SOL.png'),
                handlingfee: '0.00004 SOL≈ $30.748175', // 手续费
                moneytime: '≈1 ' + t('account_asset_minutes'), // 到账时间
                ChainId: '501',
            },
            {
                name: 'BSC (BNB Chain)',
                icon: require('@/assets/images/chain-logo/BSC.png'),
                handlingfee: '0.00004 BSC≈ $30.748175', // 手续费
                moneytime: '≈3 ' + t('account_asset_minutes'), // 到账时间
                ChainId: '56',
            },
            {
                name: 'BASE (Base Chain)',
                icon: require('@/assets/images/chain-logo/Base.png'),
                handlingfee: '0.00004 SOL≈ $30.748175',
                moneytime: '≈5 ' + t('account_asset_minutes'),
                ChainId: '8453',
            },
            // {
            //     name: 'ETH (Ethereum)',
            //     icon: EthLogo,
            //     handlingfee: '0.00004 ETH≈ $30.748175',
            //     moneytime: '≈5 ' + t('account_asset_minutes'),
            //     ChainId: '1',
            // },
            {
                name: 'TRON (Tron)',
                icon: require('@/assets/images/chain-logo/TRON.png'),
                handlingfee: '0.00004 TRX≈ $30.748175',
                moneytime: '≈5 ' + t('account_asset_minutes'),
                ChainId: '1120',
            },
        ]
    }, [])
    const get2FACodeValue = (value) => {
        setCode2FA(value)
    }
    const symboyType = (symbol) => {
        if (symbol === 'USDT') {
            return {
                symbol: 'USDT',
                isdisable: false,
            }
        } else {
            return {
                symbol: symbol + '.M',
                isdisable: true,
            }
        }
    }

    // 切换网络后，如果地址已有值则重新触发校验
    useEffect(() => {
        if (getValues('address')) {
            trigger('address')
        }
    }, [selectChain])

    const handleNetworkFee = useCallback(() => {
        setVisible(!visible)
    }, [visible])

    const handleAddressValidation = useCallback(
        (value) => {
            const trimmedValue = value.trim()
            // 如果选择的链为sol 则只验证 Solana 地址
            if (selectChain === 0) {
                try {
                    new PublicKey(trimmedValue)
                    return true
                } catch (e) {
                    return t('account_asset_enter_correct_address')
                }
            } else if (selectChain === 3) {
                const trc20Regex = /^T[1-9A-HJ-NP-Za-km-z]{33}$/
                const isTRC20Address = trc20Regex.test(trimmedValue)

                if (isTRC20Address) {
                    return true
                }
                return t('correct_tron_address_prompt')
            } else {
                // 选择的链为 BSC 或 BASE 则验证 EVM 地址
                const isEVMAddress = /^0x[a-fA-F0-9]{40}$/.test(trimmedValue)
                if (isEVMAddress) {
                    return true
                }
                return t('stonks_please_enter_ethereum_address')
            }
        },
        [withdrawalInfo.name, selectChain],
    )

    const buttonIsDisabled = useCallback(() => {
        if (userTypeLoading || !hasWithdrawableBalance || !hasResolvedUserType) return true
        const address = watch('address')
        const amount = watch('amount')
        const amountNum = Number.parseFloat(amount)
        const isAddressValid = handleAddressValidation(address) === true
        const isAmountValid = withdrawalInfo.name === 'USDT' ? amountNum > FIX_FEE : amountNum > 0
        const withinBalance =
            Number.isFinite(amountNum) && Number.isFinite(withdrawableBalance)
                ? amountNum <= withdrawableBalance + 1e-8
                : false
        let isTronLimitValid = true
        if (selectChain === 3) {
            isTronLimitValid = amountNum <= 50000
        }
        return Boolean(!(isAddressValid && isAmountValid && withinBalance && isTronLimitValid))
    }, [
        watch,
        handleAddressValidation,
        selectChain,
        withdrawalInfo.name,
        FIX_FEE,
        userTypeLoading,
        hasWithdrawableBalance,
        withdrawableBalance,
        hasResolvedUserType,
    ])

    const onSubmit = useCallback(
        (formData) => {
            const { address, amount } = formData ?? getValues()
            const params = {
                coin: symboyType(withdrawalInfo.name).symbol,
                addressTo: address,
                amount: parseFloat(amount),
                chainType: Number(selectNetwork[selectChain].ChainId),
            }
            if (requires2FACode) {
                params.twoFACode = code2FA
            }
            stockWithdraw(params)
                .then((res) => {
                    console.log('[ 提现申请 ] >', res)
                    if (res.extra.code == 0) {
                        setShow2FAModal(false)
                        setCodeError2FA(false)
                        setCode2FA('')
                        setSuccessPage(true)
                    } else if (res.extra.code == 12005) {
                        if (requires2FACode) {
                            setCodeError2FA(true)
                        } else {
                            toast.show({
                                message: res.extra.msg,
                                type: 'error',
                                duration: 2000,
                            })
                        }
                    } else {
                        toast.show({
                            message: res.extra.msg,
                            type: 'error',
                            duration: 2000,
                        })
                    }
                })
                .catch((error) => {
                    console.error('[ 提币失败 ] >', error)
                    setShow2FAModal(false)
                })
            console.log('提交提现申请', { address, amount }, params)
        },
        [
            code2FA,
            getValues,
            selectChain,
            selectNetwork,
            requires2FACode,
            withdrawalInfo.name,
            toast,
        ],
    )

    const handleSuccessConfirm = useCallback(() => {
        navigation.navigate('BottomTabs', { screen: 'AccontPage' })
    }, [navigation])

    const handleScan = useCallback(() => {
        navigation.navigate('ScreenQrcode', {
            onScanComplete: (result) => {
                setValue('address', result)
            },
        })
    }, [navigation])

    if (successPage) {
        return (
            <View
                className="flex-col items-center justify-center flex-1 px-3"
                style={{ paddingBottom: insets.bottom + verticalScale(32) }}
            >
                {/* <Text className="text-[--color-text] font-[600] text-[18px] leading-5">提现申请成功</Text> */}
                <View className="flex-col items-center justify-center flex-1 gap-6">
                    <View className="w-[100px] h-[100px] rounded-full bg-[--color-text-green] justify-center items-center mb-6">
                        <SuccessIcon2 size={scale(48)} />
                    </View>
                    <Text className="text-[--color-text] font-[600] text-[18px] leading-5">
                        {t('account_asset_withdraw_submitted')}
                    </Text>
                    <Text className="text-[--color-text-weak] font-[400] text-[14px] leading-4 text-center">
                        {t('account_asset_withdraw_confirmation')}
                    </Text>
                </View>
                <View className="w-full">
                    <Button
                        title={t('account_asset_ok')}
                        onPress={handleSuccessConfirm}
                        style={{
                            backgroundColor: jsTheme[theme].btnBgColor,
                        }}
                        fontColor="--bg-color"
                        borderRadius={scale(8)}
                    />
                </View>
            </View>
        )
    }

    return (
        <>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <View
                    className="flex-col justify-between flex-1 px-3"
                    style={{ paddingBottom: insets.bottom + verticalScale(32) }}
                >
                    <View>
                        <FormField
                            label={t('account_asset_withdraw') + t('account_asset_address')}
                            name="address"
                            control={control}
                            rules={{
                                required: t('account_asset_address_cannot_empty'),
                                validate: handleAddressValidation,
                            }}
                            placeholder={t('account_asset_long_press_paste')}
                            errors={errors}
                            onFocus={setAddressInputFocused}
                            onBlur={() => setAddressInputFocused(null)}
                            focusedField={addressInputFocused}
                            rightSlot={
                                <View className="flex-row items-center gap-3">
                                    {!!watch('address') && (
                                        <Pressable
                                            onPress={() => {
                                                setValue('address', '', { shouldValidate: true })
                                            }}
                                        >
                                            <CloseIcon />
                                        </Pressable>
                                    )}
                                    {/* <TouchableOpacity className="mt-1" onPress={handleScan}>
                                        <ScanIcon size={18} />
                                    </TouchableOpacity> */}
                                </View>
                            }
                        />
                        <FormField
                            label={t('account_asset_withdraw') + t('account_asset_network')}
                            name="network"
                            control={control}
                            rules={{ required: '提现网络不能为空' }}
                            placeholder="请选择提现网络"
                            errors={errors}
                            onFocus={setNetworkInputFocused}
                            onBlur={() => setNetworkInputFocused(null)}
                            focusedField={networkInputFocused}
                            readOnly={true}
                            rightSlot={
                                <Pressable
                                    disabled={symboyType(withdrawalInfo.name).isdisable}
                                    hitSlop={20}
                                    onPress={() => {
                                        selectNetworkCardRef.current?.open()
                                    }}
                                >
                                    <View
                                        style={{
                                            paddingTop: verticalScale(15),
                                            marginRight: scale(-3),
                                        }}
                                    >
                                        <DownArrow />
                                    </View>
                                </Pressable>
                            }
                        />
                        <FormField
                            label={
                                t('account_asset_withdraw') + t('commonall_colheader_title_amount')
                            }
                            name="amount"
                            control={control}
                            rules={{
                                required: t('account_asset_enter_withdraw_amount'),
                                validate: (value) =>
                                    parseFloat(value) > 0 ||
                                    t('account_asset_amount_greater_than_zero'),
                            }}
                            keyboardType="numeric"
                            placeholder={t('account_asset_enter_withdraw_amount')}
                            errors={errors}
                            onFocus={setAmountInputFocused}
                            onBlur={() => setAmountInputFocused(null)}
                            focusedField={amountInputFocused}
                            rightSlot={
                                <View className="flex-row items-center">
                                    <Text className="text-[--color-text] font-[600] text-[14px] pr-3">
                                        USDT
                                    </Text>
                                    <Pressable
                                        onPress={() => {
                                            setValue('amount', withdrawalInfo?.balance, {
                                                shouldValidate: true,
                                            })
                                        }}
                                    >
                                        <Text
                                            className="font-[500] text-[14px]"
                                            style={{ color: jsTheme[theme].colorTextGreenDeep }}
                                        >
                                            {t('commonall_column_tab_all')}
                                        </Text>
                                    </Pressable>
                                </View>
                            }
                        />
                        <View className="flex-row justify-between">
                            <Text className="text-[--color-text-subtle] font-[500] text-[12px]">
                                {t('account_asset_equivalent')}:{' '}
                                {'$ ' +
                                    (truncateDecimalTrimZero(
                                        Number(withdrawalInfo?.price) *
                                            Number(withdrawalInfo?.balance),
                                        2,
                                    ) ?? '0')}
                            </Text>
                            <Text className="text-[--color-text-subtle] font-[500] text-[12px]">
                                {t('account_asset_available')}:{' '}
                                {truncateDecimalTrimZero(withdrawalInfo?.balance, 2) ?? '0'}
                            </Text>
                        </View>
                    </View>
                    <View className="flex-col items-center">
                        <View className="flex-col w-full gap-5">
                            <View className="flex-row items-center justify-between">
                                <Pressable onPress={handleNetworkFee}>
                                    <Text className="text-[--color-text] font-[600] text-[14px] leading-5">
                                        {' '}
                                        {t('commonall_column_tab_network_fee')}
                                    </Text>
                                    <View style={[styles.dotted]} />
                                </Pressable>
                                <Text className="text-[--color-text] font-[500] text-[14px] leading-5">
                                    {FIX_FEE} USDT
                                </Text>
                            </View>
                            <View className="flex-row items-center justify-between">
                                <View>
                                    <Text className="text-[--color-text] font-[600] text-[14px] leading-5">
                                        {' '}
                                        {t('account_asset_expected_arrival')}
                                    </Text>
                                </View>
                                <Text className="text-[--color-text] font-[600] text-[18px] leading-5">
                                    {Math.max(Number(watch('amount')) - FIX_FEE, 0).toFixed(2)} USDT
                                </Text>
                            </View>
                        </View>
                        <View className="w-full mt-8">
                            <Button
                                // type="black"
                                title={t('account_asset_withdraw')}
                                isDisabled={buttonIsDisabled()}
                                onPress={() => {
                                    if (!hasResolvedUserType) return
                                    if (normalizedUserType === 1) {
                                        handleSubmit(onSubmit)()
                                        return
                                    }
                                    if (normalizedUserType === 2) {
                                        setCodeError2FA(false)
                                        setShow2FAModal(true)
                                    }
                                }}
                                style={{
                                    backgroundColor: jsTheme[theme].btnBgColor,
                                }}
                                fontColor="--bg-color"
                                borderRadius={scale(8)}
                            />
                        </View>
                    </View>
                </View>
            </TouchableWithoutFeedback>
            <BottomCard ref={selectNetworkCardRef}>
                <View className="gap-6 px-6">
                    <View className="flex-col gap-6 mt-6">
                        <Text className="text-[--color-text] font-[600] text-[18px] leading-5">
                            {t('receive_network')}
                        </Text>
                    </View>
                    <View className="flex-row gap-2 items-center bg-[--color-background-primary100] border border-[--color-border-line] rounded-[8px] px-4 py-3">
                        <Tips size={scale(14)} />
                        <Text className="text-[--color-text] font-[400] text-[12px] leading-5">
                            {t('account_asset_withdraw_network_warning')}
                        </Text>
                    </View>
                    {selectNetwork.map((item, index) => (
                        <Pressable
                            key={`network-chain-${index}`}
                            className={`flex-col gap-2 p-4 border border-[${index == selectChain ? '--color-text' : '--color-border-line'}] rounded-[12px]`}
                            onPress={() => {
                                setSelectChain(index)
                                setValue('network', item.name)
                                selectNetworkCardRef.current?.close()
                            }}
                        >
                            <View className="flex-row items-center gap-2">
                                <Image source={item.icon} className="w-4 h-4"></Image>
                                <Text className="text-[--color-text] font-[500] text-[16px] mb-1">
                                    {item.name}
                                </Text>
                            </View>
                            {/* 去除手续费 */}
                            {/* <Text className="text-[--color-text-weak] font-[400] text-[12px]">
                                {t('commonall_column_tab_fees')}：{item.handlingfee}
                            </Text> */}
                            <Text className="text-[--color-text-weak] font-[400] text-[12px]">
                                {t('account_asset_arrival_time')}：{item.moneytime}
                            </Text>
                        </Pressable>
                    ))}
                </View>
            </BottomCard>
            {/* 网络费用模态框 */}
            <ModalAlert
                visible={visible}
                onClose={handleNetworkFee}
                containerStyle={styles.modalContainer}
            >
                <View className="px-6" style={styles.modalTopSpace}>
                    <View className="flex-col" style={styles.modalGap}>
                        <View className="flex-row items-center justify-center">
                            <Text className="text-[--color-text] text-[18px] font-[600] leading-[18px]">
                                {t('account_asset_withdraw_fee_title')}
                            </Text>
                        </View>
                        <View className="flex-row">
                            <Text className="text-[--color-text] text-[14px] font-[400] leading-[20px]">
                                {t('account_asset_withdraw_fee_content')}
                            </Text>
                        </View>
                        <Pressable
                            className="flex-row justify-center border-[--color-background-primary100] border-t"
                            onPress={handleNetworkFee}
                        >
                            <Text
                                className=" text-[--color-text] text-[16px] font-[500] leading-[17px]"
                                style={styles.modalButtonText}
                            >
                                {t('account_asset_ok')}
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </ModalAlert>
            <Modal
                isOpen={show2FAModal}
                onClose={() => {
                    setShow2FAModal(false)
                }}
                size="md"
                avoidKeyboard
            >
                <ModalBackdrop className="bg-[#222]" />
                <ModalContent className="bg-[--bg-color] rounded-2xl border-0">
                    <ModalHeader>
                        <Heading size="md" className="text-[--color-text]">
                            {t('verification_bind_the_identity')}
                        </Heading>
                        <ModalCloseButton>
                            <GUIcon
                                as={CloseIcon}
                                size="md"
                                className="stroke-background-400 group-[:hover]/modal-close-button:stroke-background-700 group-[:active]/modal-close-button:stroke-background-900 group-[:focus-visible]/modal-close-button:stroke-background-900"
                            />
                        </ModalCloseButton>
                    </ModalHeader>
                    <ModalBody>
                        <Text className="text-[--color-text]">
                            {t('input_verification_code_the_identity')}
                        </Text>
                        <VerificationCodeInput getCodeValue={get2FACodeValue} />
                        {codeError2FA && (
                            <Text className="text-[--color-text-error] mt-2 text-[12px]">
                                {t('verification_code_error')}
                            </Text>
                        )}
                    </ModalBody>
                    <ModalFooter>
                        <GUIButton
                            className="w-full h-12  rounded-full px-4 bg-[--color-text] items-center justify-center"
                            onPress={handleSubmit(onSubmit)}
                            disabled={step2Loading}
                        >
                            {step2Loading ? (
                                <ButtonSpinner color={'#d9d9d9'} />
                            ) : (
                                <ButtonText className="text-[--color-text-high] text-lg">
                                    {t('ok_component_okline_common_confirm')}
                                </ButtonText>
                            )}
                        </GUIButton>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </>
    )
}

const styles = StyleSheet.create({
    dotted: {
        marginLeft: scale(3),
        height: StyleSheet.hairlineWidth,
        marginTop: verticalScale(2),
        borderBottomWidth: 1,
        borderBottomColor: '#383838',
        borderStyle: 'dashed',
    },
    modalContainer: {
        borderRadius: scale(20),
    },
    modalTopSpace: {
        paddingTop: verticalScale(32),
    },
    modalGap: {
        gap: verticalScale(24),
    },
    modalButtonText: {
        paddingVertical: verticalScale(15),
        paddingHorizontal: scale(15),
    },
})
