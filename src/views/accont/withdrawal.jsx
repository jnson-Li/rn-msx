import React, { useState, useLayoutEffect, useCallback, useRef, useMemo, useEffect } from 'react'
import Animated from 'react-native-reanimated'
import {
    View,
    TouchableOpacity,
    TouchableWithoutFeedback,
    Keyboard,
    Image,
    StyleSheet,
    Pressable,
} from 'react-native'
import LottieView from 'lottie-react-native'
import AppText from '@/components/AppText'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { HistoryIcon, Tips, CloseIcon, ScanIcon, WarningIcon2 } from '@/assets/icon'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import BottomCard from '@/components/BottomCard'
import { useForm } from 'react-hook-form'
import FormField from '@/components/FormField.jsx'
import { PublicKey } from '@solana/web3.js'
import ModalAlert from '@/components/ModalAlert'
import { stockWithdraw, checkWithdrawInternalAddress } from '@/api/us-trade.js'
import { getTrialFundSummary, getStockContractPositions } from '@/api/contract'
import { getUserType } from '@/api/auth'
import { stockMyAcctPos } from '@/api/us-trade'
import DashedUnderlineText from '@/views/home/components/DashedUnderlineText'
import Withdraw2FASheet from '@/views/accont/components/Withdraw2FASheet'
import { useToast } from '@/hooks/useToast.jsx'
import { useIsFocused } from '@react-navigation/core'
import { proportStyles } from '@/styles/proportStyles'
import BigNumber from 'bignumber.js'
import AppButton from '@/components/AppButton'
import TransferTrialFundTipsSheet from '@/views/accont/components/TransferTrialFundTipsSheet'
import TransferTrialFundTipsBanner from '@/views/accont/components/TransferTrialFundTipsBanner'
import {
    proportionalFontScale,
    proportionalScale,
    ps,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import { getUserProfile } from '@/api/auth'
import { setUserInfo } from '@/store/slices/userslices'
import { truncateDecimalTrimZero, formatNumberWithCommasFixed2 } from '@/utils/utils'
import Icon from '@/components/Icon'
import { useBottomSheetArrowAnimation } from '@/features/trade/contract/hooks/useBottomSheetArrowAnimation'
import finishSmallDark from '@/assets/lottie/finish/small/finish_small_dark.json'
import finishSmallLight from '@/assets/lottie/finish/small/finish_small_light.json'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Checkbox, CheckboxIcon, CheckboxIndicator } from '@/components/ui/checkbox'
import { CheckIcon } from '@/components/ui/icon'
import { WITHDRAW_ADDRESS_TIP_DISMISSED_UNTIL_KEY } from '@/constants/storageKeys'

const ADDRESS_TIP_STORAGE_KEY = WITHDRAW_ADDRESS_TIP_DISMISSED_UNTIL_KEY
const ADDRESS_TIP_DISMISS_MS = 24 * 60 * 60 * 1000

const ACCOUNT_TYPES = {
    FUNDING: 3, // 资金账户
    TRADING: 1, // 交易账户
}

const scaleUp = (size) => proportionalScale(size)

export default function withdrawalScreen({ route, navigation }) {
    const dispatch = useDispatch()
    const { theme, userInfo } = useSelector((state) => state.user)
    const [visible, setVisible] = useState(false)
    // 输入框聚焦状态
    const [addressInputFocused, setAddressInputFocused] = useState(null)
    const [networkInputFocused, setNetworkInputFocused] = useState(null)
    const [amountInputFocused, setAmountInputFocused] = useState(null)
    const [userType, setUserType] = useState(null)
    const [userTypeLoading, setUserTypeLoading] = useState(true)
    const [userProfile, setUserProfile] = useState(null)
    const [userProfileLoading, setUserProfileLoading] = useState(true)
    const [show2FAModal, setShow2FAModal] = useState(false)
    const [codeError2FA, setCodeError2FA] = useState(false)
    const withdrawalInfo = route.params
    const isUcWithdraw = withdrawalInfo?.name === 'UC'

    const [selectChain, setSelectChain] = useState(isUcWithdraw ? 0 : null) //设置选择的链; withdrawalInfo.name === 'USDT' ? 0 : 2
    const selectNetworkCardRef = useRef(null)
    const {
        animatedStyle: selectNetworkArrowAnimatedStyle,
        openArrow: openSelectNetworkArrow,
        syncArrow: syncSelectNetworkArrow,
    } = useBottomSheetArrowAnimation()
    const bind2FACardRef = useRef(null)
    const [successPage, setSuccessPage] = useState(false)
    const [localBalance, setLocalBalance] = useState(withdrawalInfo?.balance)
    const [code2FA, setCode2FA] = useState('')
    const [step2Loading, setStep2Loading] = useState(false)
    // 新增风险提示弹窗
    const [showRiskModal, setShowRiskModal] = useState(false)
    const [riskConfirmed, setRiskConfirmed] = useState(false)
    const [hasPosition, setHasPosition] = useState(false)
    const [trialFundSummary, setTrialFundSummary] = useState(null)
    const [trialFundTipsOpen, setTrialFundTipsOpen] = useState(false)
    const [hasTrialFundPosition, setHasTrialFundPosition] = useState(false)
    // 提现地址确认提示弹窗
    const [showAddressTipModal, setShowAddressTipModal] = useState(false)
    const [addressTipDontRemind, setAddressTipDontRemind] = useState(false)
    const lastShownAddressTipRef = useRef('')
    // 平台内部地址提示弹窗
    const [showInternalAddressModal, setShowInternalAddressModal] = useState(false)
    const [internalRecipientUser, setInternalRecipientUser] = useState(null)
    const lastShownInternalAddressRef = useRef('')
    const internalAddressCheckRequestIdRef = useRef(0)
    const toast = useToast()
    const isFocused = useIsFocused()
    const insets = useSafeAreaInsets()
    const successAnimationRef = useRef(null)
    const fillColor = theme === 'light' ? '#000' : '#fff'
    const finishSmallSource = theme === 'dark' ? finishSmallDark : finishSmallLight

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
            network: isUcWithdraw ? 'ETH (Ethereum)' : '',
            amount: '',
        },
        mode: 'onChange', // onChange onBlur
    })
    const { t, i18n } = useTranslation()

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
                        ...proportStyles.pt5,
                        ...proportStyles.pl8,
                        justifyContent: 'center',
                        alignItems: 'center',
                    }}
                >
                    <HistoryIcon />
                </Pressable>
            ),
        })
        // 选择非USDT的时候,默认BASE链  目前提现只有USDT 默认不选择任何链
        // setValue(
        //     'network',
        //     symboyType(withdrawalInfo.name).isdisable
        //         ? selectNetwork[2].name
        //         : selectNetwork[selectChain].name,
        // )
    }, [navigation, withdrawalInfo])

    useEffect(() => {
        const unsubscribe = navigation.addListener('beforeRemove', () => {
            Keyboard.dismiss()
        })
        return unsubscribe
    }, [navigation])

    useEffect(() => {
        setUserProfileLoading(true)
        getUserProfile()
            .then((res) => {
                const profile = res?.data ?? null
                setUserProfile(profile)

                dispatch(setUserInfo(profile))
            })
            .catch((err) => {
                console.log('get user profile failed', err)
            })
            .finally(() => {
                setUserProfileLoading(false)
            })
    }, [isFocused])

    useEffect(() => {
        let cancelled = false
        if (!isFocused) return
        if (!userProfile?.email) {
            setUserType(null)
            setUserTypeLoading(false)
            return
        }
        setUserTypeLoading(true)
        getUserType({ email: userProfile.email })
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
    }, [isFocused, userProfile?.email])

    // 初始加载及页面重新获得焦点时：检查持仓风险提示 + 刷新可用余额
    useEffect(() => {
        if (!isFocused) return
        stockMyAcctPos({})
            .then((res) => {
                const positionExists = !!res?.data?.hasPosition
                setHasPosition(positionExists)
                if (positionExists) {
                    setShowRiskModal(true)
                }
                const items = res?.data?.items
                if (Array.isArray(items)) {
                    const current = items.find((item) => item.symbol === withdrawalInfo.name)
                    if (current != null) {
                        setLocalBalance(truncateDecimalTrimZero(current.balance, 2))
                    }
                }
            })
            .catch((err) => {
                console.log('获取美股账户持仓失败', err)
            })
    }, [isFocused])

    // localBalance 更新后，重新触发 amount 校验，清除"余额不足"提示
    useEffect(() => {
        if (getValues('amount')) {
            trigger('amount')
        }
    }, [localBalance])

    useEffect(() => {
        if (!successPage) return
        successAnimationRef.current?.play()
    }, [successPage, finishSmallSource])

    /** 可提现余额（数字）；无效则为 NaN */
    const withdrawableBalance = useMemo(() => {
        const raw = localBalance
        if (raw === null || raw === undefined || raw === '') return NaN
        const n =
            typeof raw === 'number' ? raw : Number.parseFloat(String(raw).trim().replace(/,/g, ''))
        return Number.isFinite(n) ? n : NaN
    }, [localBalance])

    const hasWithdrawableBalance = withdrawableBalance > 0

    /** 接口可能返回数字或字符串，统一成数字再判断 */
    const normalizedUserType = useMemo(() => {
        if (userType == null || userType === '') return null
        const n = Number(userType)
        return Number.isFinite(n) ? n : null
    }, [userType])

    const requires2FACode = normalizedUserType === 2
    const hasResolvedUserType = normalizedUserType === 1 || normalizedUserType === 2

    /** 提现来源账户：优先 route 透传，否则按 userType 推断（1=交易，2=资金） */
    const accountType = useMemo(() => {
        const fromRoute = withdrawalInfo?.accountType
        if (fromRoute != null && fromRoute !== '') {
            const n = Number(fromRoute)
            if (Number.isFinite(n)) return n
        }
        if (normalizedUserType === 1) return ACCOUNT_TYPES.TRADING
        if (normalizedUserType === 2) return ACCOUNT_TYPES.FUNDING
        return null
    }, [withdrawalInfo?.accountType, normalizedUserType])

    const isTradingAccount = accountType === ACCOUNT_TYPES.TRADING

    const remainingTrialFund = useMemo(() => {
        const value = Number(trialFundSummary?.remainingTrialFund)
        return Number.isFinite(value) && value > 0 ? value : 0
    }, [trialFundSummary])

    const shouldShowTrialFundTips = useMemo(() => {
        return isTradingAccount && remainingTrialFund > 0
    }, [isTradingAccount, remainingTrialFund])

    useEffect(() => {
        if (!isFocused || !isTradingAccount) {
            setTrialFundSummary(null)
            return
        }
        let cancelled = false
        getTrialFundSummary()
            .then((res) => {
                if (cancelled) return
                if (res.extra?.code === 0) {
                    setTrialFundSummary(res.data ?? {})
                } else {
                    setTrialFundSummary(null)
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    setTrialFundSummary(null)
                }
            })
        return () => {
            cancelled = true
        }
    }, [isFocused, isTradingAccount])

    useEffect(() => {
        if (!isFocused || !isTradingAccount) return
        let cancelled = false
        getStockContractPositions({ page: 1, pageSize: 100 })
            .then((res) => {
                if (res.extra?.code === 0) {
                    if (cancelled) return
                    const positions = res.data?.posList ?? []
                    const isHasTrialFundPosition = positions.some(
                        (item) => !!item.isTrialFundPosition,
                    )
                    setHasTrialFundPosition(isHasTrialFundPosition)
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    console.log('获取体验金仓位失败', err)
                    setHasTrialFundPosition(false)
                }
            })
        return () => {
            cancelled = true
        }
    }, [isFocused, isTradingAccount])

    const FIX_FEE = useMemo(() => {
        // UC 提现免手续费；其余统一 0.5
        return isUcWithdraw ? 0 : 0.5
    }, [isUcWithdraw])

    const selectNetwork = useMemo(() => {
        const allNetworks = [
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
            {
                name: 'ETH (Ethereum)',
                icon: require('@/assets/images/chain-logo/ETH.png'),
                handlingfee: '0.00004 ETH≈ $30.748175',
                moneytime: '≈5 ' + t('account_asset_minutes'),
                ChainId: '1',
            },
            {
                name: 'TRON (Tron)',
                icon: require('@/assets/images/chain-logo/TRON.png'),
                handlingfee: '0.00004 TRX≈ $30.748175',
                moneytime: '≈5 ' + t('account_asset_minutes'),
                ChainId: '1120',
            },
        ]
        if (isUcWithdraw) {
            return allNetworks.filter((item) => item.ChainId === '1')
        }
        return allNetworks
    }, [isUcWithdraw, t])
    const selectedNetwork = selectChain === null ? null : selectNetwork[selectChain]
    const selectedChainId = selectedNetwork?.ChainId

    const get2FACodeValue = (value) => {
        setCode2FA(value)
        if (codeError2FA) {
            setCodeError2FA(false)
        }
    }

    const handleClose2FAModal = useCallback(() => {
        setShow2FAModal(false)
        setCode2FA('')
        setCodeError2FA(false)
    }, [])

    const symboyType = (symbol) => {
        if (symbol === 'USDT' || symbol === 'UC') {
            return {
                symbol,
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

    const handleAddressInputBlur = useCallback(async () => {
        setAddressInputFocused(null)
        const address = getValues('address')?.trim()
        if (!address) return

        const requestId = ++internalAddressCheckRequestIdRef.current
        try {
            const res = await checkWithdrawInternalAddress({
                address,
            })
            if (requestId !== internalAddressCheckRequestIdRef.current) return
            const recipientInfo = res?.data?.info
            const isInternalAddress =
                res?.extra?.code === 0 &&
                !!recipientInfo &&
                typeof recipientInfo === 'object' &&
                Object.keys(recipientInfo).length > 0
            if (isInternalAddress) {
                if (lastShownInternalAddressRef.current === address) return
                lastShownInternalAddressRef.current = address
                setInternalRecipientUser(recipientInfo)
                setShowInternalAddressModal(true)
                return
            }
        } catch (e) {
            if (requestId !== internalAddressCheckRequestIdRef.current) return
            console.log('check internal withdraw address failed', e)
        }

        if (lastShownAddressTipRef.current === address) return
        try {
            const stored = await AsyncStorage.getItem(ADDRESS_TIP_STORAGE_KEY)
            if (stored && parseInt(stored, 10) > Date.now()) return
        } catch (e) {
            console.log('read address tip dismissal failed', e)
        }
        lastShownAddressTipRef.current = address
        setAddressTipDontRemind(false)
        setShowAddressTipModal(true)
    }, [getValues, selectedChainId])

    const handleInternalAddressConfirm = useCallback(() => {
        setShowInternalAddressModal(false)
        // 跳转后允许返回再输入同一地址时重新提示
        lastShownInternalAddressRef.current = ''
        navigation.navigate('InternalTransfer', {
            name: withdrawalInfo.name,
            balance: localBalance,
            accountType: withdrawalInfo?.accountType,
            recipientType: 'uid',
            prefillRecipient: internalRecipientUser,
            prefillAccount: getValues('address')?.trim(),
        })
    }, [getValues, navigation, withdrawalInfo, localBalance, internalRecipientUser])

    const handleAddressTipConfirm = useCallback(async () => {
        if (addressTipDontRemind) {
            try {
                await AsyncStorage.setItem(
                    ADDRESS_TIP_STORAGE_KEY,
                    String(Date.now() + ADDRESS_TIP_DISMISS_MS),
                )
            } catch (e) {
                console.log('save address tip dismissal failed', e)
            }
        }
        setShowAddressTipModal(false)
    }, [addressTipDontRemind])

    const handleAddressValidation = useCallback(
        (value) => {
            const trimmedValue = value.trim()
            if (selectChain === null) {
                return true
            }
            // 如果选择的链为sol 则只验证 Solana 地址
            if (selectedChainId === '501') {
                try {
                    new PublicKey(trimmedValue)
                    return true
                } catch (e) {
                    return t('account_asset_enter_correct_address')
                }
            } else if (selectedChainId === '1120') {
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
        [selectChain, selectedChainId],
    )

    const buttonIsDisabled = useCallback(() => {
        if (
            userProfileLoading ||
            userTypeLoading ||
            !userProfile ||
            !hasWithdrawableBalance ||
            !hasResolvedUserType ||
            hasTrialFundPosition
        )
            return true
        const address = watch('address')
        const network = watch('network')
        const amount = watch('amount')
        const amountNum = Number.parseFloat(amount)
        const isAddressValid = handleAddressValidation(address) === true
        const isNetworkValid = !!network
        const isAmountValid = isUcWithdraw
            ? Number.isFinite(amountNum) && amountNum > 0
            : withdrawalInfo.name === 'USDT'
              ? Number.isFinite(amountNum) && amountNum >= 5 && amountNum > FIX_FEE
              : Number.isFinite(amountNum) && amountNum > 0
        const withinBalance =
            Number.isFinite(amountNum) && Number.isFinite(withdrawableBalance)
                ? amountNum <= withdrawableBalance + 1e-8
                : false
        let isTronLimitValid = true
        if (selectedChainId === '1120') {
            isTronLimitValid = amountNum <= 50000000
        }
        return Boolean(
            !(
                isAddressValid &&
                isNetworkValid &&
                isAmountValid &&
                withinBalance &&
                isTronLimitValid
            ),
        )
    }, [
        watch,
        handleAddressValidation,
        selectChain,
        selectedChainId,
        withdrawalInfo.name,
        FIX_FEE,
        userProfile,
        userProfileLoading,
        userTypeLoading,
        hasWithdrawableBalance,
        withdrawableBalance,
        hasResolvedUserType,
        hasTrialFundPosition,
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

            // 这里判断 如果code2FA有值 则需要2FA校验  不在根据userType == 2 判断
            // if (requires2FACode) {
            //     params.twoFACode = code2FA
            // }

            if (code2FA) {
                params.twoFACode = code2FA
            }

            setStep2Loading(true)
            stockWithdraw(params)
                .then((res) => {
                    if (res.extra.code == 0) {
                        setShow2FAModal(false)
                        setCodeError2FA(false)
                        setCode2FA('')
                        setSuccessPage(true)
                    } else if (res.extra.code == 12005) {
                        if (code2FA) {
                            setCodeError2FA(true)
                        }
                    } else {
                        setShow2FAModal(false)
                        setCodeError2FA(false)
                        setCode2FA('')
                        setTimeout(() => {
                            toast.show({
                                message: res.extra.msg,
                                type: 'error',
                                duration: 2000,
                            })
                        }, 300)
                    }
                })
                .catch((error) => {
                    console.error('[ 提币失败 ] >', error)
                    setShow2FAModal(false)
                })
                .finally(() => {
                    setStep2Loading(false)
                })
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

    const proceedWithdrawPress = useCallback(() => {
        const amount = getValues('amount')
        const isCanWithdraw = new BigNumber(amount).minus(FIX_FEE).isLessThan(0.1)

        const has2FAEnabled = !!userProfile?.two_fa_enabled
        const canSubmitWithout2FA = normalizedUserType === 1 && !has2FAEnabled

        if (canSubmitWithout2FA) {
            handleSubmit(onSubmit)()
            return
        }

        if (has2FAEnabled) {
            setCodeError2FA(false)
            setShow2FAModal(true)
            return
        }

        bind2FACardRef.current?.open()
        // TODO: 打开底部弹窗，引导用户先完成认证并开启 2FA
    }, [
        getValues,
        FIX_FEE,
        normalizedUserType,
        userProfile?.two_fa_enabled,
        handleSubmit,
        onSubmit,
    ])

    const handleWithdrawPress = useCallback(() => {
        if (userProfileLoading || !userProfile || !hasResolvedUserType) return
        if (hasPosition && !riskConfirmed) {
            setShowRiskModal(true)
            return
        }
        if (shouldShowTrialFundTips) {
            setTrialFundTipsOpen(true)
            return
        }
        proceedWithdrawPress()
    }, [
        hasResolvedUserType,
        userProfile,
        userProfileLoading,
        hasPosition,
        riskConfirmed,
        shouldShowTrialFundTips,
        proceedWithdrawPress,
    ])

    const handleTrialFundTipsConfirm = useCallback(() => {
        setTrialFundTipsOpen(false)
        proceedWithdrawPress()
    }, [proceedWithdrawPress])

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

    const handleTransfer = useCallback(() => {
        navigation.navigate('Transfer')
    }, [navigation])

    if (successPage) {
        return (
            <View
                className="flex-col items-center justify-center flex-1"
                style={[
                    proportStyles.ph12,
                    { paddingBottom: insets.bottom + proportStyles.pb32.paddingBottom },
                ]}
            >
                {/* <AppText fontFamily="medium" className="text-[--color-text] font-[600] text-[18px] leading-5">提现申请成功</AppText> */}
                <View
                    className="flex-col items-center justify-center flex-1"
                    style={[proportStyles.gap24, { width: ps(320) }]}
                >
                    <LottieView
                        ref={successAnimationRef}
                        source={finishSmallSource}
                        style={[
                            {
                                width: ps(72),
                                height: ps(72),
                            },
                        ]}
                        resizeMode="contain"
                        autoPlay={false}
                        loop={false}
                    />
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text] font-[600]"
                        style={[proportStyles.fs18, proportStyles.lh20]}
                    >
                        {t('account_asset_withdraw_submitted')}
                    </AppText>
                    <AppText
                        fontFamily="regular"
                        className="text-[--color-text-weak] font-[400] text-center"
                        style={[proportStyles.fs14, proportStyles.lh20]}
                    >
                        {t('account_asset_withdraw_confirmation')}
                    </AppText>
                </View>
                <View className="w-full">
                    <AppButton
                        className="rounded-full"
                        style={styles.authButton}
                        textStyle={styles.authButtonText}
                        textClassName="font-semibold"
                        onPress={handleSuccessConfirm}
                        type="withdraw"
                    >
                        {t('account_asset_ok')}
                    </AppButton>
                </View>
            </View>
        )
    }

    return (
        <>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <View
                    className="flex-col justify-between flex-1"
                    style={[
                        proportStyles.ph20,
                        { paddingBottom: insets.bottom + proportStyles.pb32.paddingBottom },
                    ]}
                >
                    <View>
                        {hasTrialFundPosition && <TransferTrialFundTipsBanner />}
                        <FormField
                            label={
                                t('account_asset_withdraw') +
                                (i18n.language === 'en' ? ' ' : '') +
                                t('account_asset_address')
                            }
                            name="address"
                            control={control}
                            rules={{
                                required:
                                    selectChain === null
                                        ? false
                                        : t('account_asset_address_cannot_empty'),
                                validate: handleAddressValidation,
                            }}
                            placeholder={t('account_asset_long_press_paste')}
                            errors={errors}
                            onFocus={setAddressInputFocused}
                            onBlur={handleAddressInputBlur}
                            focusedField={addressInputFocused}
                            highlightEnds={4}
                            rightSlot={
                                <View className="flex-row items-center" style={proportStyles.gap12}>
                                    {!!watch('address') && (
                                        <Pressable
                                            onPress={() => {
                                                lastShownInternalAddressRef.current = ''
                                                lastShownAddressTipRef.current = ''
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
                        <Pressable
                            disabled={isUcWithdraw}
                            onPress={() => {
                                if (isUcWithdraw) return
                                Keyboard.dismiss()
                                setTimeout(() => {
                                    openSelectNetworkArrow()
                                    selectNetworkCardRef.current?.open()
                                }, 150)
                            }}
                        >
                            <View pointerEvents="none">
                                <FormField
                                    label={
                                        t('account_asset_withdraw') +
                                        (i18n.language === 'en' ? ' ' : '') +
                                        t('account_asset_network')
                                    }
                                    name="network"
                                    control={control}
                                    rules={{ required: t('account_asset_network_cannot_empty') }}
                                    placeholder={t('account_asset_select_network')}
                                    errors={errors}
                                    onFocus={setNetworkInputFocused}
                                    onBlur={() => setNetworkInputFocused(null)}
                                    focusedField={networkInputFocused}
                                    readOnly={true}
                                    rightSlot={
                                        isUcWithdraw ? null : (
                                            <View
                                                style={{
                                                    width: scaleUp(24),
                                                    height: scaleUp(24),
                                                    marginRight: -proportStyles.mr3.marginRight,
                                                    justifyContent: 'center',
                                                    alignItems: 'center',
                                                }}
                                            >
                                                <Animated.View
                                                    style={selectNetworkArrowAnimatedStyle}
                                                >
                                                    <Icon
                                                        size={scaleUp(18)}
                                                        className="text-[--color-text]"
                                                        icon="&#xe62a;"
                                                    />
                                                </Animated.View>
                                            </View>
                                        )
                                    }
                                />
                            </View>
                        </Pressable>

                        <FormField
                            label={
                                t('account_asset_withdraw') +
                                (i18n.language === 'en' ? ' ' : '') +
                                t('commonall_colheader_title_amount')
                            }
                            name="amount"
                            control={control}
                            rules={{
                                required: t('account_asset_enter_withdraw_amount'),
                                validate: {
                                    greaterThanZero: (value) => {
                                        const amountNum = parseFloat(value)
                                        if (isUcWithdraw) {
                                            return (
                                                (Number.isFinite(amountNum) && amountNum > 0) ||
                                                t('account_asset_enter_withdraw_amount')
                                            )
                                        }
                                        return (
                                            amountNum >= 5 ||
                                            t('account_asset_withdraw_min_amount').replace(
                                                '{num}',
                                                '5',
                                            )
                                        )
                                    },
                                    notExceedBalance: (value) =>
                                        parseFloat(value) <= withdrawableBalance ||
                                        t('account_asset_insufficient_available_balance'),
                                },
                            }}
                            keyboardType="numeric"
                            placeholder={t('account_asset_enter_withdraw_amount')}
                            errors={errors}
                            hideErrorMessage
                            onFocus={setAmountInputFocused}
                            onBlur={() => setAmountInputFocused(null)}
                            focusedField={amountInputFocused}
                            rightSlot={
                                <View className="flex-row items-center">
                                    <AppText
                                        fontFamily="medium"
                                        className="text-[--color-text] font-[600]"
                                        style={[proportStyles.fs14, proportStyles.pr12]}
                                    >
                                        {withdrawalInfo.name}
                                    </AppText>
                                    <Pressable
                                        onPress={() => {
                                            setValue('amount', localBalance, {
                                                shouldValidate: true,
                                            })
                                        }}
                                    >
                                        <AppText
                                            fontFamily="medium"
                                            className="font-[500]"
                                            style={[
                                                proportStyles.fs14,
                                                { color: jsTheme[theme].colorTextGreenDeep },
                                            ]}
                                        >
                                            {t('commonall_column_tab_all')}
                                        </AppText>
                                    </Pressable>
                                </View>
                            }
                        />

                        <View className="flex-row justify-between">
                            <View className="flex-row items-center" style={proportStyles.gap12}>
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text-subtle] font-[500]"
                                    style={proportStyles.fs12}
                                    useFontForAllLanguages
                                >
                                    {t('account_asset_equivalent')}:{' '}
                                    {'$ ' +
                                        formatNumberWithCommasFixed2(
                                            Number(withdrawalInfo?.price) * Number(localBalance),
                                            '0.00',
                                        )}
                                </AppText>
                                {normalizedUserType === 2 &&
                                    withdrawalInfo.name === 'USDT' &&
                                    Number.isFinite(parseFloat(watch('amount'))) &&
                                    parseFloat(watch('amount')) > withdrawableBalance && (
                                        <Pressable onPress={handleTransfer}>
                                            <AppText
                                                fontFamily="medium"
                                                style={proportStyles.fs12}
                                                className="text-[--color-text-green-deep] font-[500]"
                                            >
                                                {t('account_asset_transfer')}
                                            </AppText>
                                        </Pressable>
                                    )}
                            </View>

                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text-subtle] font-[500]"
                                style={proportStyles.fs12}
                                useFontForAllLanguages
                            >
                                {t('account_asset_available')}:{' '}
                                {formatNumberWithCommasFixed2(localBalance, '0.00')}
                            </AppText>
                        </View>

                        {!!errors.amount && (
                            <View
                                className="flex-row items-center bg-[#FEAE2B29]"
                                style={styles.amountErrorBanner}
                            >
                                <WarningIcon2 color="#EC980E" />
                                <AppText
                                    fontFamily="medium"
                                    className="flex-1 font-[400] text-[#EC980E]"
                                    style={proportStyles.fs12}
                                >
                                    {errors.amount.message || errors.amount}
                                </AppText>
                            </View>
                        )}
                    </View>
                    <View className="flex-col items-center">
                        <View className="flex-col w-full" style={proportStyles.gap20}>
                            <View className="flex-row items-center justify-between">
                                <Pressable onPress={handleNetworkFee}>
                                    <DashedUnderlineText
                                        dashColor={jsTheme[theme].colorText}
                                        style={[
                                            proportStyles.fs14,
                                            proportStyles.lh20,
                                            {
                                                fontWeight: '600',
                                            },
                                        ]}
                                    >
                                        {t('commonall_column_tab_network_fee')}
                                    </DashedUnderlineText>
                                </Pressable>
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text] font-[500]"
                                    style={[proportStyles.fs14, proportStyles.lh20]}
                                    useFontForAllLanguages
                                >
                                    {formatNumberWithCommasFixed2(FIX_FEE, '0.00')}{' '}
                                </AppText>
                            </View>
                            <View className="flex-row items-center justify-between">
                                <View>
                                    <AppText
                                        fontFamily="medium"
                                        className="text-[--color-text] font-[600]"
                                        style={[proportStyles.fs14, proportStyles.lh20]}
                                    >
                                        {/* {' '} */}
                                        {t('account_asset_expected_arrival')}
                                    </AppText>
                                </View>
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text] font-[600]"
                                    style={[proportStyles.fs18, proportStyles.lh20]}
                                    useFontForAllLanguages
                                >
                                    {Math.max(Number(watch('amount')) - FIX_FEE, 0).toFixed(2)}{' '}
                                    {withdrawalInfo?.name}
                                </AppText>
                            </View>
                        </View>
                        <View className="w-full" style={proportStyles.mt32}>
                            {/* <Button
                                // type="black"
                                title={t('account_asset_withdraw')}
                                isDisabled={buttonIsDisabled()}
                                onPress={handleWithdrawPress}
                                style={{
                                    backgroundColor: jsTheme[theme].btnBgColor,
                                    borderRadius: 22,
                                }}
                                fontColor="--bg-color"
                                borderRadius={proportStyles.br8.borderRadius}
                            /> */}

                            <AppButton
                                className="rounded-full"
                                style={[
                                    styles.authButton,
                                    buttonIsDisabled() && {
                                        backgroundColor: jsTheme[theme].colorTextPlaceholder,
                                    },
                                ]}
                                textStyle={[
                                    styles.authButtonText,
                                    buttonIsDisabled() && {
                                        color: jsTheme[theme].colorTextSubtleWeak,
                                    },
                                ]}
                                textClassName={`font-semibold${
                                    buttonIsDisabled() ? ' !text-[--color-text-subtle-weak]' : ''
                                }`}
                                disabled={buttonIsDisabled()}
                                onPress={handleWithdrawPress}
                                type="withdraw"
                            >
                                {t('account_asset_withdraw')}
                            </AppButton>
                        </View>
                    </View>
                </View>
            </TouchableWithoutFeedback>
            <BottomCard
                ref={selectNetworkCardRef}
                snapPoints={['80%']}
                handleChanges={syncSelectNetworkArrow}
                handleAnimate={syncSelectNetworkArrow}
                handleDismiss={syncSelectNetworkArrow}
            >
                <View style={[proportStyles.gap24]}>
                    <View className="flex-col" style={[proportStyles.gap24]}>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[600]"
                            style={[proportStyles.fs18, proportStyles.lh20]}
                        >
                            {t('receive_network')}
                        </AppText>
                    </View>
                    <View
                        className="flex-row items-center"
                        style={[
                            proportStyles.gap4,
                            proportStyles.br8,
                            proportStyles.ph16,
                            proportStyles.pv12,
                            {
                                backgroundColor:
                                    theme === 'dark' ? 'rgba(225,225,225,0.12)' : '#f2f2f2',
                            },
                        ]}
                    >
                        <Tips size={proportStyles.w14.width} fill={fillColor} />
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] flex-1 font-[400]"
                            style={[proportStyles.fs12, proportStyles.lh20]}
                        >
                            {t('account_asset_withdraw_network_warning')}
                        </AppText>
                    </View>
                    {selectNetwork.map((item, index) => (
                        <Pressable
                            key={`network-chain-${index}`}
                            className={`flex-col border border-[${index == selectChain ? '--color-text' : '--color-border-line'}]`}
                            style={[proportStyles.gap8, proportStyles.p16, proportStyles.br12]}
                            onPress={() => {
                                setSelectChain(index)
                                setValue('network', item.name)
                                selectNetworkCardRef.current?.close()
                            }}
                        >
                            <View className="flex-row items-center" style={proportStyles.gap8}>
                                <Image
                                    source={item.icon}
                                    style={[proportStyles.w16, proportStyles.h16]}
                                />
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text] font-[500]"
                                    style={[proportStyles.fs16]}
                                >
                                    {item.name}
                                </AppText>
                            </View>
                            {/* 去除手续费 */}
                            {/* <AppText fontFamily="medium" className="text-[--color-text-weak] font-[400] text-[12px]">
                                {t('commonall_column_tab_fees')}：{item.handlingfee}
                            </AppText> */}
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text-weak] font-[400]"
                                style={proportStyles.fs12}
                                useFontForAllLanguages
                            >
                                {t('account_asset_arrival_time')}：{item.moneytime}
                            </AppText>
                        </Pressable>
                    ))}
                </View>
            </BottomCard>
            {/* 2fa弹窗 - 绑定身份验证器App */}
            <BottomCard ref={bind2FACardRef} clickisable={false}>
                <View style={[proportStyles.gap24, proportStyles.pb8]}>
                    <View className="flex-col items-center" style={proportStyles.gap12}>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[600] text-center"
                            style={[proportStyles.fs18, proportStyles.lh20]}
                        >
                            {t('verification_setup_identity_app')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-weak] font-[400] text-center leading-normal"
                            style={[proportStyles.fs14]}
                        >
                            {t('verification_bind_the_identity_tip')}
                        </AppText>
                    </View>
                    <View className="flex-row" style={proportStyles.gap12}>
                        <Pressable
                            className="flex-1  border border-[--color-text] items-center justify-center"
                            style={[proportStyles.h40, proportStyles.br10]}
                            onPress={() => bind2FACardRef.current?.close()}
                        >
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[500]"
                                style={[proportStyles.fs16]}
                            >
                                {t('colisting_general_btn_cancel')}
                            </AppText>
                        </Pressable>
                        <Pressable
                            className="flex-1  bg-[--btn-bg-color] items-center justify-center"
                            style={[proportStyles.h40, proportStyles.br10]}
                            onPress={() => {
                                bind2FACardRef.current?.close()
                                navigation.navigate('GoogleVerification')
                            }}
                        >
                            <AppText
                                fontFamily="medium"
                                className="text-[--bg-color] font-[500]"
                                style={[proportStyles.fs16]}
                            >
                                {t('common_settings')}
                            </AppText>
                        </Pressable>
                    </View>
                </View>
            </BottomCard>

            {/* 网络费用模态框 */}
            <ModalAlert
                visible={visible}
                onClose={handleNetworkFee}
                containerStyle={styles.modalContainer}
            >
                <View style={[proportStyles.ph24, styles.modalTopSpace]}>
                    <View className="flex-col" style={styles.modalGap}>
                        <View className="flex-row items-center justify-center">
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[600]"
                                style={[proportStyles.fs18]}
                            >
                                {t('account_asset_withdraw_fee_title')}
                            </AppText>
                        </View>
                        <View className="flex-row">
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[400]"
                                style={[proportStyles.fs14, proportStyles.lh20]}
                            >
                                {t('account_asset_withdraw_fee_content')
                                    .split(/(\d+\.?\d*)/)
                                    .map((part, index) =>
                                        /^\d+\.?\d*$/.test(part) ? (
                                            <AppText
                                                key={index}
                                                fontFamily="medium"
                                                className="text-[--color-text] font-[400]"
                                                useFontForAllLanguages
                                                style={[proportStyles.fs14, proportStyles.lh20]}
                                            >
                                                {part}
                                            </AppText>
                                        ) : (
                                            part
                                        ),
                                    )}
                            </AppText>
                        </View>
                        <Pressable
                            style={{ marginHorizontal: -proportStyles.ph24.paddingHorizontal }}
                            className="flex-row justify-center  border-[--color-border-line] border-t"
                            onPress={handleNetworkFee}
                        >
                            <AppText
                                fontFamily="medium"
                                className=" text-[--color-text] font-[500]"
                                style={[
                                    proportStyles.fs16,
                                    proportStyles.lh17,
                                    styles.modalButtonText,
                                ]}
                            >
                                {t('account_asset_ok')}
                            </AppText>
                        </Pressable>
                    </View>
                </View>
            </ModalAlert>
            {/* 风险提示模态框 */}
            <ModalAlert
                visible={showRiskModal}
                onClose={() => setShowRiskModal(false)}
                containerStyle={styles.modalContainer}
                closeOnBackdrop={false}
            >
                <View style={[proportStyles.ph24, styles.modalTopSpace]}>
                    <View className="flex-col" style={styles.modalGap}>
                        <View className="flex-row items-center justify-center">
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[600]"
                                style={[proportStyles.fs18]}
                            >
                                {t('account_asset_withdraw_risk_title')}
                            </AppText>
                        </View>
                        <View className="flex-row">
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[400] leading-normal"
                                style={[proportStyles.fs14]}
                            >
                                {t('account_asset_withdraw_risk_content')}
                            </AppText>
                        </View>
                        <View
                            style={{ marginHorizontal: -ps(24) }}
                            className="flex-row border-[--color-border-line] border-t"
                        >
                            <Pressable
                                className="flex-row justify-center flex-1"
                                onPress={() => setShowRiskModal(false)}
                            >
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text] font-[500]"
                                    style={[
                                        proportStyles.fs16,
                                        proportStyles.lh17,
                                        styles.modalButtonText,
                                    ]}
                                >
                                    {t('colisting_general_btn_cancel')}
                                </AppText>
                            </Pressable>
                            <View
                                className="bg-[--color-background-primary100]"
                                style={proportStyles.w1}
                            />
                            <Pressable
                                className="flex-row justify-center flex-1"
                                onPress={() => {
                                    setRiskConfirmed(true)
                                    setShowRiskModal(false)
                                }}
                            >
                                <AppText
                                    fontFamily="medium"
                                    className="font-[600] text-[--color-text-down]"
                                    style={[
                                        proportStyles.fs16,
                                        proportStyles.lh17,
                                        styles.modalButtonText,
                                    ]}
                                >
                                    {t('account_asset_withdraw_risk_continue')}
                                </AppText>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </ModalAlert>
            {/* 2fa谷歌验证底部弹窗 */}
            <Withdraw2FASheet
                visible={show2FAModal}
                error={codeError2FA}
                loading={step2Loading}
                onCodeChange={get2FACodeValue}
                onConfirm={handleSubmit(onSubmit)}
                onClose={handleClose2FAModal}
            />
            {/* 提现地址确认提示模态框 */}
            <ModalAlert
                visible={showAddressTipModal}
                onClose={() => setShowAddressTipModal(false)}
                containerStyle={styles.modalContainer}
                closeOnBackdrop={false}
            >
                <View style={[proportStyles.ph24, styles.modalTopSpace]}>
                    <View className="flex-col" style={styles.modalGapAddress}>
                        <View className="flex-row items-center justify-center">
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[600]"
                                style={[proportStyles.fs18]}
                            >
                                {t('account_asset_withdraw_address_tip_title')}
                            </AppText>
                        </View>
                        <View className="flex-row">
                            <AppText
                                fontFamily="medium"
                                className="flex-1 text-center text-[--color-text] font-[400] leading-normal"
                                style={[proportStyles.fs14]}
                            >
                                {t('account_asset_withdraw_address_tip_content')}
                            </AppText>
                        </View>
                        <View
                            className="flex-row items-center"
                            style={[proportStyles.gap6, proportStyles.pb20]}
                        >
                            <Checkbox
                                value="withdraw-address-tip-dismiss-24h"
                                size="sm"
                                isChecked={addressTipDontRemind}
                                onChange={setAddressTipDontRemind}
                            >
                                <CheckboxIndicator
                                    className={
                                        addressTipDontRemind
                                            ? 'border-0 bg-[--color-text]'
                                            : 'border border-[--color-icon-subtle] bg-[--bg-color]'
                                    }
                                >
                                    <CheckboxIcon as={CheckIcon} className="text-[--bg-color]" />
                                </CheckboxIndicator>
                            </Checkbox>
                            <Pressable
                                onPress={() => setAddressTipDontRemind((prev) => !prev)}
                                hitSlop={8}
                            >
                                <AppText
                                    fontFamily="regular"
                                    className="text-[--color-text]"
                                    style={proportStyles.fs14}
                                >
                                    {t('account_asset_withdraw_address_tip_dont_remind_24h')}
                                </AppText>
                            </Pressable>
                        </View>
                        <View
                            style={{ marginHorizontal: -ps(24) }}
                            className="flex-row border-[--color-border-line] border-t"
                        >
                            <Pressable
                                className="flex-row justify-center flex-1"
                                onPress={() => setShowAddressTipModal(false)}
                            >
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text-weak] font-[500]"
                                    style={[
                                        proportStyles.fs16,
                                        proportStyles.lh17,
                                        styles.modalButtonText,
                                    ]}
                                >
                                    {t('colisting_general_btn_cancel')}
                                </AppText>
                            </Pressable>
                            <View
                                className="bg-[--color-background-primary100]"
                                style={proportStyles.w1}
                            />
                            <Pressable
                                className="flex-row justify-center flex-1"
                                onPress={handleAddressTipConfirm}
                            >
                                <AppText
                                    fontFamily="medium"
                                    className="font-[600] text-[--color-text]"
                                    style={[
                                        proportStyles.fs16,
                                        proportStyles.lh17,
                                        styles.modalButtonText,
                                    ]}
                                >
                                    {t('account_asset_withdraw_address_tip_confirm')}
                                </AppText>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </ModalAlert>
            {/* 平台内部地址提示模态框 */}
            <ModalAlert
                visible={showInternalAddressModal}
                onClose={() => setShowInternalAddressModal(false)}
                containerStyle={styles.modalContainer}
                closeOnBackdrop={false}
            >
                <View style={[proportStyles.ph24, styles.modalTopSpace]}>
                    <View className="flex-col" style={styles.modalGap}>
                        <View className="flex-row items-center justify-center">
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[600]"
                                style={[proportStyles.fs18]}
                            >
                                {t('withdraw_internal_address_tip_title')}
                            </AppText>
                        </View>
                        <View className="flex-row">
                            <AppText
                                fontFamily="medium"
                                className="flex-1 text-center text-[--color-text] font-[400] leading-normal"
                                style={[proportStyles.fs14]}
                            >
                                {t('withdraw_internal_address_tip_content')}
                            </AppText>
                        </View>
                        <Pressable
                            style={{ marginHorizontal: -proportStyles.ph24.paddingHorizontal }}
                            className="flex-row justify-center border-[--color-border-line] border-t"
                            onPress={handleInternalAddressConfirm}
                        >
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[500]"
                                style={[
                                    proportStyles.fs16,
                                    proportStyles.lh17,
                                    styles.modalButtonText,
                                ]}
                            >
                                {t('account_asset_withdraw_address_tip_confirm')}
                            </AppText>
                        </Pressable>
                    </View>
                </View>
            </ModalAlert>
            <TransferTrialFundTipsSheet
                open={trialFundTipsOpen}
                onClose={() => setTrialFundTipsOpen(false)}
                onConfirm={handleTrialFundTipsConfirm}
            />
        </>
    )
}

const styles = StyleSheet.create({
    roundFull: {
        borderRadius: 9999,
    },
    dotted: {
        ...proportStyles.ml3,
        height: StyleSheet.hairlineWidth,
        ...proportStyles.mt2,
        borderBottomWidth: 1,
        borderBottomColor: '#383838',
        borderStyle: 'dashed',
    },
    modalContainer: {
        ...proportStyles.br20,
    },
    modalTopSpace: {
        ...proportStyles.pt32,
    },
    modalGap: {
        ...proportStyles.gap24,
    },
    modalGapAddress: {
        ...proportStyles.gap16,
    },
    modalButtonText: {
        ...proportStyles.pv15,
        ...proportStyles.ph15,
    },
    authButton: {
        height: proportionalVerticalScale(44),
    },
    authButtonText: {
        fontSize: proportionalFontScale(16),
    },
    amountErrorBanner: {
        ...proportStyles.mt10,
        ...proportStyles.p8,
        ...proportStyles.br8,
        ...proportStyles.gap6,
    },
})
