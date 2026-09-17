import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
    View,
    Pressable,
    TouchableWithoutFeedback,
    Keyboard,
    Image,
    StyleSheet,
    ActivityIndicator,
    ScrollView,
    InteractionManager,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useSelector, useDispatch } from 'react-redux'
import BigNumber from 'bignumber.js'

import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import TransferFormField from '@/views/accont/components/TransferFormField'
import RecipientUserCard from '@/views/accont/components/RecipientUserCard'
import BottomCard from '@/components/BottomCard'
import ModalAlert from '@/components/ModalAlert'
import Withdraw2FASheet from '@/views/accont/components/Withdraw2FASheet'
import DashedUnderlineText from '@/views/home/components/DashedUnderlineText'
import { HistoryIcon, Tips } from '@/assets/icon'
import Icon from '@/components/Icon'
import { useToast } from '@/hooks/useToast'
import { proportStyles } from '@/styles/proportStyles'
import { jsTheme } from '@/theme/jstheme'
import { proportionalFontScale, proportionalVerticalScale, ps } from '@/utils/size-matters'
import {
    truncateDecimalTrimZero,
    truncateDecimals2,
    formatNumberWithCommasFixed2,
} from '@/utils/utils'
import { internalTransferPost, queryInternalTransferReceiver } from '@/api/us-trade'
import { getUserProfile } from '@/api/auth'
import { setUserInfo } from '@/store/slices/userslices'
import useInternalTransfer from '@/views/accont/hooks/useInternalTransfer'

const AMOUNT_PATTERN = /^\d{0,12}(\.\d{0,6})?$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const TRANSFER_FEE = 0
const MEMO_MAX_LENGTH = 50

const RECIPIENT_TABS = [
    { labelKey: 'internal_transfer_recipient_email', value: 'email' },
    { labelKey: 'internal_transfer_recipient_uid', value: 'uid' },
]

function isPositiveAmount(value) {
    return new BigNumber(value || 0).gt(0)
}

function buildResolvedRecipient(rawValue, recipientType, data) {
    const uid = data?.uid ?? data?.id ?? data?.userId
    return {
        uid: String(uid),
        email: data?.email || (recipientType === 'email' ? rawValue : ''),
        nickname:
            data?.nickname ||
            data?.nickName ||
            data?.inviteCode ||
            data?.invite_code ||
            data?.username ||
            '',
        avatar: data?.avatar || data?.avatarUrl || data?.avatar_url || '',
        query: rawValue,
        recipientType,
    }
}

function InfoRow({ label, children, valueTone = 'default' }) {
    return (
        <View className="flex-row items-center justify-between">
            <AppText
                fontFamily="regular"
                className="text-[--color-text-subtle] font-[400]"
                style={proportStyles.fs14}
            >
                {label}
            </AppText>
            <AppText
                fontFamily="medium"
                className={
                    valueTone === 'success'
                        ? 'text-[--color-text-green-deep] font-[500]'
                        : 'text-[--color-text] font-[500]'
                }
                style={proportStyles.fs14}
                useFontForAllLanguages
            >
                {children}
            </AppText>
        </View>
    )
}

function UnavailableBalanceRow({ label, value }) {
    const active = isPositiveAmount(value)

    return (
        <View className="flex-row items-center justify-between">
            <AppText
                fontFamily="regular"
                className="text-[--color-text-subtle] font-[400]"
                style={proportStyles.fs14}
            >
                {label}
            </AppText>
            <AppText
                fontFamily="medium"
                className={
                    active
                        ? 'text-[--color-text] font-[500]'
                        : 'text-[--color-text-subtle] font-[400]'
                }
                style={proportStyles.fs14}
                useFontForAllLanguages
            >
                {formatNumberWithCommasFixed2(value, '0.00')}
            </AppText>
        </View>
    )
}

export default function InternalTransferScreen({ route, navigation }) {
    const { t } = useTranslation()
    const dispatch = useDispatch()
    const toast = useToast()
    const insets = useSafeAreaInsets()
    const { theme, userInfo } = useSelector((state) => state.user)
    const fillColor = theme === 'light' ? '#000' : '#fff'

    const routeParams = route.params || {}
    const name = routeParams.name || routeParams.symbol || 'USDT'
    const balance = routeParams.balance ?? 0
    const prefillRecipient = routeParams.prefillRecipient
    const initialRecipientType = routeParams.recipientType === 'uid' ? 'uid' : 'email'

    const {
        assetInfo,
        hasPosition,
        refetchAssetInfo,
        refetchUnavailableDetail,
        unavailableDetail,
    } = useInternalTransfer({
        name,
        balance,
    })

    const [showRiskDialog, setShowRiskDialog] = useState(false)
    const [show2FAModal, setShow2FAModal] = useState(false)
    const [codeError2FA, setCodeError2FA] = useState(false)
    const [code2FA, setCode2FA] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [transferResult, setTransferResult] = useState(null)
    const [recipientType, setRecipientType] = useState(initialRecipientType)
    const [focusedField, setFocusedField] = useState(null)
    const [resolvedRecipient, setResolvedRecipient] = useState(null)
    const [recipientNotFound, setRecipientNotFound] = useState(false)
    const [queryingRecipient, setQueryingRecipient] = useState(false)
    const recipientNotFoundRef = useRef(false)
    /** 查到收款人后先展示候选卡片；点击卡片后才确认选中并收起输入框 */
    const [recipientInputCollapsed, setRecipientInputCollapsed] = useState(false)
    const recipientQuerySeq = useRef(0)
    const lastLookupKeyRef = useRef('')
    const resolvedRecipientRef = useRef(null)
    const recipientLookupTimerRef = useRef(null)
    const focusedFieldRef = useRef(null)
    const riskConfirmed = useRef(false)
    const confirmCardRef = useRef(null)
    const resultCardRef = useRef(null)
    const unavailableCardRef = useRef(null)
    const bind2FACardRef = useRef(null)
    /** BottomSheet 关闭后再开下一层：避免两层 BottomCard 叠层抢手势 */
    const pendingAfterConfirmRef = useRef(null)

    const updateRecipientNotFound = useCallback((next) => {
        recipientNotFoundRef.current = !!next
        setRecipientNotFound(!!next)
    }, [])

    const {
        control,
        handleSubmit,
        getValues,
        setValue,
        clearErrors,
        setError,
        trigger,
        reset,
        formState: { errors, isValid },
    } = useForm({
        defaultValues: {
            email: '',
            uid: '',
            amount: '',
            memo: '',
        },
        mode: 'onChange',
    })

    const amount = useWatch({ control, name: 'amount' })
    const email = useWatch({ control, name: 'email' })
    const uid = useWatch({ control, name: 'uid' })

    const expectedArrival = useMemo(() => {
        if (!amount || !isPositiveAmount(amount)) return null
        const result = new BigNumber(amount || 0).minus(TRANSFER_FEE)
        return result.gt(0) ? result.toString() : '0'
    }, [amount])

    const unavailableRows = useMemo(
        () => [
            {
                label: t('internal_transfer_withdrawing'),
                value: unavailableDetail?.withdrawingAmount,
            },
            {
                label: t('internal_transfer_spot_order'),
                value: unavailableDetail?.rwaSpotOrder,
            },
            {
                label: t('internal_transfer_contract_order'),
                value: unavailableDetail?.contractPendingOrder,
            },
            {
                label: t('internal_transfer_contract_position'),
                value: unavailableDetail?.contractOpenMargin,
            },
            {
                label: 'IPO',
                value: unavailableDetail?.ipoSubscribeAmount,
            },
        ],
        [t, unavailableDetail],
    )

    const unavailableBalance = useMemo(
        () =>
            unavailableRows
                .reduce((total, item) => total.plus(item.value || 0), new BigNumber(0))
                .toString(),
        [unavailableRows],
    )

    useLayoutEffect(() => {
        navigation.setOptions({
            title: t('internal_transfer_nav_title', { symbol: assetInfo.symbol }),
            headerRight: () => (
                <Pressable
                    onPress={() => navigation.navigate('WithdrawalRecord', { tab: 'internal' })}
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
    }, [assetInfo.symbol, navigation, t])

    useEffect(() => {
        const unsubscribe = navigation.addListener('beforeRemove', () => {
            Keyboard.dismiss()
        })
        return unsubscribe
    }, [navigation])

    useEffect(() => {
        getUserProfile()
            .then((res) => {
                const profile = res?.data ?? null
                if (profile) {
                    dispatch(setUserInfo(profile))
                }
            })
            .catch((err) => {
                console.log('get user profile failed', err)
            })
    }, [dispatch])

    useEffect(() => {
        if (!prefillRecipient) return

        const nextRecipientType = routeParams.recipientType === 'uid' ? 'uid' : 'email'
        setRecipientType(nextRecipientType)

        const fieldName = nextRecipientType === 'email' ? 'email' : 'uid'
        const uid = prefillRecipient.uid ?? prefillRecipient.id ?? prefillRecipient.userId
        const rawValue =
            nextRecipientType === 'uid'
                ? String(uid ?? '').trim()
                : String(prefillRecipient.email || '').trim()
        const accountInput = String(routeParams.prefillAccount || rawValue).trim()

        if (!rawValue) return

        setValue(fieldName, rawValue, {
            shouldDirty: true,
            shouldTouch: true,
            shouldValidate: true,
        })

        if (uid == null || uid === '') return

        const nextRecipient = buildResolvedRecipient(
            accountInput,
            nextRecipientType,
            prefillRecipient,
        )
        lastLookupKeyRef.current = `${nextRecipientType}:${rawValue}`
        resolvedRecipientRef.current = nextRecipient
        setResolvedRecipient(nextRecipient)
        updateRecipientNotFound(false)
        // 预填已解析收款人：折叠输入框，只展示 card
        setRecipientInputCollapsed(true)
        clearErrors([fieldName])
    }, [
        prefillRecipient,
        routeParams.prefillAccount,
        routeParams.recipientType,
        setValue,
        clearErrors,
        updateRecipientNotFound,
    ])

    useEffect(() => {
        if (!hasPosition || riskConfirmed.current) return
        setShowRiskDialog(true)
    }, [hasPosition])

    const clearResolvedRecipient = useCallback(() => {
        recipientQuerySeq.current += 1
        lastLookupKeyRef.current = ''
        resolvedRecipientRef.current = null
        setResolvedRecipient(null)
        updateRecipientNotFound(false)
        setQueryingRecipient(false)
        setRecipientInputCollapsed(false)
        clearErrors(['email', 'uid'])
    }, [clearErrors, updateRecipientNotFound])

    const handleRecipientFocus = useCallback((name) => {
        focusedFieldRef.current = name
        setFocusedField(name)
    }, [])

    const handleRecipientBlur = useCallback(() => {
        const fieldName = focusedFieldRef.current
        focusedFieldRef.current = null
        setFocusedField(null)
        // 失焦后再校验格式，避免输入过程中错误文案反复显隐导致布局抖动
        if (fieldName === 'email' || fieldName === 'uid') {
            trigger(fieldName)
        }
    }, [trigger])

    const handleSelectRecipient = useCallback(() => {
        if (!resolvedRecipientRef.current) return
        Keyboard.dismiss()
        focusedFieldRef.current = null
        setFocusedField(null)
        setRecipientInputCollapsed(true)
    }, [])

    const handleRecipientTypeChange = useCallback(
        (nextRecipientType) => {
            setRecipientType(nextRecipientType)
            clearResolvedRecipient()
            setValue('email', '', { shouldValidate: false })
            setValue('uid', '', { shouldValidate: false })
        },
        [clearResolvedRecipient, setValue],
    )

    const onFillAmount = useCallback(() => {
        const nextAmount = truncateDecimalTrimZero(Number(assetInfo.balance), 6) || '0'
        setValue('amount', nextAmount, {
            shouldDirty: true,
            shouldTouch: true,
            shouldValidate: true,
        })
    }, [assetInfo.balance, setValue])

    const validateAmount = useCallback(
        (value) => {
            if (!value) return t('internal_transfer_amount_required')

            const valueBN = new BigNumber(value)
            const balanceBN = new BigNumber(assetInfo.balance || 0)

            if (!valueBN.isFinite()) return t('internal_transfer_amount_required')
            if (valueBN.lt(0.1)) return t('internal_transfer_amount_min')
            if (valueBN.gt(balanceBN)) return t('account_asset_insufficient_available_balance')

            return true
        },
        [assetInfo.balance, t],
    )

    const validateRecipient = useCallback(
        (value) => {
            const currentValue = String(value || '').trim()
            const isSelf =
                recipientType === 'email'
                    ? currentValue.toLowerCase() === userInfo?.email?.trim()?.toLowerCase()
                    : currentValue === String(userInfo?.id)

            return isSelf ? t('internal_transfer_cannot_transfer_self') : true
        },
        [recipientType, t, userInfo?.email, userInfo?.id],
    )

    /** 输入聚焦时跳过格式/必填错误，避免 onChange 与 clearErrors 打架导致页面抖动 */
    const validateEmailField = useCallback(
        (value) => {
            const currentValue = String(value || '').trim()
            if (focusedFieldRef.current === 'email') {
                if (EMAIL_PATTERN.test(currentValue)) {
                    return validateRecipient(currentValue)
                }
                return true
            }
            if (!currentValue) return t('internal_transfer_email_placeholder')
            if (!EMAIL_PATTERN.test(currentValue)) return t('internal_transfer_email_invalid')
            const selfCheck = validateRecipient(currentValue)
            if (selfCheck !== true) return selfCheck
            // 失焦 trigger 只做格式校验时，保留 lookup 的「找不到收款人」
            if (recipientNotFoundRef.current) return t('internal_transfer_recipient_not_found')
            return true
        },
        [t, validateRecipient],
    )

    const validateUidField = useCallback(
        (value) => {
            const currentValue = String(value || '').trim()
            const isValidUidLength = currentValue.length >= 1

            if (focusedFieldRef.current === 'uid') {
                if (isValidUidLength) {
                    return validateRecipient(currentValue)
                }
                return true
            }
            if (!currentValue) return t('internal_transfer_uid_placeholder')
            if (!isValidUidLength) return t('internal_transfer_uid_placeholder')
            const selfCheck = validateRecipient(currentValue)
            if (selfCheck !== true) return selfCheck
            if (recipientNotFoundRef.current) return t('internal_transfer_recipient_not_found')
            return true
        },
        [t, validateRecipient],
    )

    const lookupRecipient = useCallback(
        async (inputValue) => {
            const fieldName = recipientType === 'email' ? 'email' : 'uid'
            const rawValue = String(inputValue ?? getValues(fieldName) ?? '').trim()

            if (!rawValue) {
                clearResolvedRecipient()
                return
            }

            if (recipientType === 'uid' && rawValue.length < 1) {
                return
            }

            if (recipientType === 'email' && !EMAIL_PATTERN.test(rawValue)) {
                return
            }

            const lookupKey = `${recipientType}:${rawValue}`
            if (lookupKey === lastLookupKeyRef.current) {
                return
            }
            lastLookupKeyRef.current = lookupKey

            const selfCheck = validateRecipient(rawValue)
            if (selfCheck !== true) {
                recipientQuerySeq.current += 1
                setQueryingRecipient(false)
                resolvedRecipientRef.current = null
                setResolvedRecipient(null)
                updateRecipientNotFound(false)
                setError(fieldName, { type: 'manual', message: selfCheck })
                return
            }

            const seq = ++recipientQuerySeq.current
            setQueryingRecipient(true)
            updateRecipientNotFound(false)
            resolvedRecipientRef.current = null
            setResolvedRecipient(null)
            clearErrors([fieldName])

            try {
                const payload = { account: String(rawValue) }
                const res = await queryInternalTransferReceiver(payload)
                if (seq !== recipientQuerySeq.current) return

                const recipientInfo = res?.data?.info
                const uid = recipientInfo?.uid
                const hasUser = res?.extra?.code === 0 && Number(uid) > 0

                if (hasUser) {
                    const nextRecipient = buildResolvedRecipient(
                        rawValue,
                        recipientType,
                        recipientInfo,
                    )
                    resolvedRecipientRef.current = nextRecipient
                    setResolvedRecipient(nextRecipient)
                    updateRecipientNotFound(false)
                    clearErrors([fieldName])
                    return
                }

                resolvedRecipientRef.current = null
                setResolvedRecipient(null)
                updateRecipientNotFound(true)
                setError(fieldName, {
                    type: 'manual',
                    message: t('internal_transfer_recipient_not_found'),
                })
            } catch (error) {
                if (seq !== recipientQuerySeq.current) return
                console.error('查询收款人失败', error)
                resolvedRecipientRef.current = null
                setResolvedRecipient(null)
                updateRecipientNotFound(true)
                setError(fieldName, {
                    type: 'manual',
                    message: t('internal_transfer_recipient_not_found'),
                })
            } finally {
                if (seq === recipientQuerySeq.current) {
                    setQueryingRecipient(false)
                }
            }
        },
        [
            clearErrors,
            clearResolvedRecipient,
            getValues,
            recipientType,
            setError,
            t,
            updateRecipientNotFound,
            validateRecipient,
        ],
    )

    /** 输入过程中触发：UID 非空 / 邮箱合法后防抖请求；变更则取消上次并重新请求 */
    const handleRecipientValueChange = useCallback(
        (nextValue) => {
            const value = String(nextValue || '')
            const trimmed = value.trim()

            if (recipientLookupTimerRef.current) {
                clearTimeout(recipientLookupTimerRef.current)
                recipientLookupTimerRef.current = null
            }

            // 输入变化时作废进行中的请求与上次命中缓存，并重新展开输入框
            // 注意：不要在此处 clearErrors —— 会与 RHF onChange 校验抢状态，错误文案闪烁导致页面抖动
            recipientQuerySeq.current += 1
            lastLookupKeyRef.current = ''
            resolvedRecipientRef.current = null
            setQueryingRecipient(false)
            setResolvedRecipient(null)
            updateRecipientNotFound(false)
            setRecipientInputCollapsed(false)

            if (recipientType === 'uid') {
                if (value.length >= 1) {
                    recipientLookupTimerRef.current = setTimeout(() => {
                        recipientLookupTimerRef.current = null
                        lookupRecipient(value)
                    }, 400)
                }
                return
            }

            if (EMAIL_PATTERN.test(trimmed)) {
                recipientLookupTimerRef.current = setTimeout(() => {
                    recipientLookupTimerRef.current = null
                    lookupRecipient(trimmed)
                }, 400)
            }
        },
        [lookupRecipient, recipientType, updateRecipientNotFound],
    )

    useEffect(() => {
        return () => {
            if (recipientLookupTimerRef.current) {
                clearTimeout(recipientLookupTimerRef.current)
            }
        }
    }, [])

    const handleClearResolvedRecipient = useCallback(() => {
        const fieldName = recipientType === 'email' ? 'email' : 'uid'
        clearResolvedRecipient()
        setValue(fieldName, '', { shouldValidate: false, shouldDirty: true })
    }, [clearResolvedRecipient, recipientType, setValue])

    const canSubmitTransfer =
        isValid &&
        !!resolvedRecipient &&
        recipientInputCollapsed &&
        !recipientNotFound &&
        !queryingRecipient

    const onSubmit = useCallback(
        async (values) => {
            const memo = values.memo?.trim()
            const submitRecipientType = values.recipientType || recipientType
            const account = String(
                resolvedRecipient?.query ||
                    (submitRecipientType === 'email' ? values.email : values.uid) ||
                    '',
            ).trim()
            const toUid = Number(resolvedRecipient?.uid)

            const params = {
                account,
                to_uid: toUid,
                coin: assetInfo.symbol,
                amount: Number(values.amount),
                verify2FACode: code2FA || '',
                ...(memo ? { memo } : {}),
            }

            try {
                setSubmitting(true)
                const res = await internalTransferPost(params)
                const extraCode = res.extra?.code
                const extraMsg = res.extra?.msg || t('internal_transfer_submit_failed')

                if (extraCode === 0) {
                    setShow2FAModal(false)
                    setCodeError2FA(false)
                    setCode2FA('')
                    confirmCardRef.current?.close()
                    setTransferResult({
                        recipient: submitRecipientType === 'email' ? values.email : values.uid,
                        amount: Math.max(Number(values.amount || 0) - TRANSFER_FEE, 0),
                        symbol: assetInfo.symbol,
                    })
                    resultCardRef.current?.open()
                    return
                }

                // 2FA 错误码：留在弹窗内提示（与提现一致）
                if (extraCode === 4108) {
                    if (code2FA) {
                        setCodeError2FA(true)
                    }
                    return
                }

                // 其他错误：先关 2FA 弹窗再 toast
                setShow2FAModal(false)
                setCodeError2FA(false)
                setCode2FA('')
                setTimeout(() => {
                    toast.show({
                        message: extraMsg,
                        type: 'error',
                        duration: 2000,
                    })
                }, 300)
            } catch (error) {
                console.error('[内部转账失败]', error)
                setShow2FAModal(false)
                toast.show({
                    message: error?.message || t('internal_transfer_submit_failed'),
                    type: 'error',
                    duration: 2000,
                })
            } finally {
                setSubmitting(false)
            }
        },
        [assetInfo.symbol, code2FA, recipientType, resolvedRecipient, t, toast],
    )

    const submitTransfer = useCallback(() => {
        onSubmit({ ...getValues(), recipientType })
    }, [getValues, onSubmit, recipientType])

    const get2FACodeValue = useCallback(
        (value) => {
            setCode2FA(value)
            if (codeError2FA) {
                setCodeError2FA(false)
            }
        },
        [codeError2FA],
    )

    const handleClose2FAModal = useCallback(() => {
        setShow2FAModal(false)
        setCode2FA('')
        setCodeError2FA(false)
    }, [])

    const open2FAModal = useCallback(() => {
        setCodeError2FA(false)
        setCode2FA('')
        // 确认 BottomSheet 关闭后再开 2FA BottomSheet，避免叠层抢手势
        InteractionManager.runAfterInteractions(() => {
            setTimeout(() => {
                setShow2FAModal(true)
            }, 300)
        })
    }, [])

    const handleConfirmDismiss = useCallback(() => {
        const next = pendingAfterConfirmRef.current
        pendingAfterConfirmRef.current = null

        if (next === 'submit') {
            submitTransfer()
            return
        }
        if (next === '2fa') {
            open2FAModal()
            return
        }
        if (next === 'bind2fa') {
            InteractionManager.runAfterInteractions(() => {
                bind2FACardRef.current?.open()
            })
        }
    }, [open2FAModal, submitTransfer])

    const handleConfirmSubmit = useCallback(() => {
        // 内部转账必须开启 2FA：已开启则验码，未开启则引导绑定
        pendingAfterConfirmRef.current = userInfo?.two_fa_enabled ? '2fa' : 'bind2fa'
        confirmCardRef.current?.close()
    }, [userInfo?.two_fa_enabled])

    const handleSubmitCheck = useCallback(() => {
        Keyboard.dismiss()
        // 提交前退出「聚焦跳过格式校验」，确保必填/格式规则生效
        focusedFieldRef.current = null
        setFocusedField(null)

        if (hasPosition && !riskConfirmed.current) {
            setShowRiskDialog(true)
            return
        }

        handleSubmit(() => {
            confirmCardRef.current?.open()
        })()
    }, [handleSubmit, hasPosition])

    const handleGoToTransfer = useCallback(() => {
        navigation.navigate('Transfer')
    }, [navigation])

    const handleTransferResultClose = useCallback(() => {
        resultCardRef.current?.close()
        navigation.navigate('BottomTabs', { screen: 'AccontPage' })
    }, [navigation])

    const handleResultDismiss = useCallback(() => {
        setTransferResult(null)
        reset()
        Promise.all([refetchAssetInfo(), refetchUnavailableDetail()])
    }, [refetchAssetInfo, refetchUnavailableDetail, reset])

    return (
        <>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <View
                    className="flex-col justify-between flex-1"
                    style={{ paddingBottom: insets.bottom + proportStyles.pb32.paddingBottom }}
                >
                    <ScrollView
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={[proportStyles.pt12, proportStyles.ph20]}
                    >
                        <View
                            className="flex-row items-center"
                            style={[proportStyles.gap8, proportStyles.mb10]}
                        >
                            {RECIPIENT_TABS.map((tab) => {
                                const isActive = recipientType === tab.value
                                return (
                                    <Pressable
                                        key={tab.value}
                                        onPress={() => handleRecipientTypeChange(tab.value)}
                                        className={
                                            isActive
                                                ? 'bg-[--color-background-primary100]'
                                                : 'bg-transparent'
                                        }
                                        style={[
                                            proportStyles.ph12,
                                            proportStyles.pv6,
                                            styles.tabPill,
                                        ]}
                                    >
                                        <AppText
                                            fontFamily="medium"
                                            className={
                                                isActive
                                                    ? 'text-[--color-text] font-[500]'
                                                    : 'text-[--color-text-subtle] font-[500]'
                                            }
                                            style={proportStyles.fs12}
                                        >
                                            {t(tab.labelKey)}
                                        </AppText>
                                    </Pressable>
                                )
                            })}
                        </View>

                        {/* 未确认选中前显示输入框；确认后仅保留卡片 */}
                        {(!resolvedRecipient || !recipientInputCollapsed) &&
                            (recipientType === 'email' ? (
                                <>
                                    <TransferFormField
                                        name="email"
                                        control={control}
                                        errors={errors}
                                        placeholder={t('internal_transfer_email_placeholder')}
                                        keyboardType="email-address"
                                        focusedField={focusedField}
                                        onFocus={handleRecipientFocus}
                                        onBlur={handleRecipientBlur}
                                        onValueChange={handleRecipientValueChange}
                                        showClear
                                        rules={{
                                            validate: validateEmailField,
                                        }}
                                    />
                                    {queryingRecipient ? (
                                        <ActivityIndicator
                                            style={styles.recipientLoading}
                                            color={jsTheme[theme].colorTextSubtle}
                                        />
                                    ) : null}
                                </>
                            ) : (
                                <>
                                    <TransferFormField
                                        name="uid"
                                        control={control}
                                        errors={errors}
                                        placeholder={t('internal_transfer_uid_placeholder')}
                                        keyboardType="number-pad"
                                        focusedField={focusedField}
                                        onFocus={handleRecipientFocus}
                                        onBlur={handleRecipientBlur}
                                        onValueChange={handleRecipientValueChange}
                                        formatValue={(value) => value.replace(/\D/g, '')}
                                        showClear
                                        rules={{
                                            validate: validateUidField,
                                        }}
                                    />
                                    {queryingRecipient ? (
                                        <ActivityIndicator
                                            style={styles.recipientLoading}
                                            color={jsTheme[theme].colorTextSubtle}
                                        />
                                    ) : null}
                                </>
                            ))}

                        {/* 查到收款人后展示卡片；点击卡片后才确认选中 */}
                        {resolvedRecipient ? (
                            <View
                                style={[
                                    styles.recipientCardWrap,
                                    !recipientInputCollapsed && styles.recipientCardWrapCandidate,
                                ]}
                            >
                                <RecipientUserCard
                                    uid={resolvedRecipient.uid}
                                    nickname={resolvedRecipient.nickname}
                                    avatar={resolvedRecipient.avatar}
                                    title={
                                        resolvedRecipient.recipientType === 'email'
                                            ? resolvedRecipient.email || resolvedRecipient.query
                                            : undefined
                                    }
                                    selected={recipientInputCollapsed}
                                    onPress={
                                        recipientInputCollapsed ? undefined : handleSelectRecipient
                                    }
                                    onClear={
                                        recipientInputCollapsed
                                            ? handleClearResolvedRecipient
                                            : undefined
                                    }
                                />
                            </View>
                        ) : null}

                        <TransferFormField
                            label={t('internal_transfer_amount_label')}
                            name="amount"
                            control={control}
                            errors={errors}
                            placeholder={t('internal_transfer_amount_min')}
                            keyboardType="decimal-pad"
                            focusedField={focusedField}
                            onFocus={setFocusedField}
                            onBlur={() => setFocusedField(null)}
                            formatValue={(value, currentValue) =>
                                value === '' || AMOUNT_PATTERN.test(value) ? value : currentValue
                            }
                            rules={{ validate: validateAmount }}
                            rightSlot={
                                <View className="flex-row items-center" style={proportStyles.gap8}>
                                    <AppText
                                        fontFamily="medium"
                                        className="text-[--color-text]"
                                        style={proportStyles.fs14}
                                    >
                                        {assetInfo.symbol}
                                    </AppText>
                                    <View
                                        style={[
                                            styles.amountDivider,
                                            { backgroundColor: jsTheme[theme].colorBorderLine },
                                        ]}
                                    />
                                    <Pressable onPress={onFillAmount} hitSlop={8}>
                                        <AppText
                                            fontFamily="medium"
                                            className="text-[--color-text]"
                                            style={proportStyles.fs14}
                                        >
                                            {t('internal_transfer_all')}
                                        </AppText>
                                    </Pressable>
                                </View>
                            }
                        />

                        <View
                            className="flex-row items-center justify-between"
                            style={[proportStyles.mb16, { marginTop: -ps(8) }]}
                        >
                            <View className="flex-row items-center" style={proportStyles.gap4}>
                                <AppText
                                    fontFamily="regular"
                                    className="text-[--color-text-subtle] font-[400]"
                                    style={proportStyles.fs12}
                                    useFontForAllLanguages
                                >
                                    {t('internal_transfer_available')}:{' '}
                                    <AppText
                                        fontFamily="regular"
                                        className="text-[--color-text]"
                                        style={proportStyles.fs12}
                                        useFontForAllLanguages
                                    >
                                        {formatNumberWithCommasFixed2(assetInfo.balance, '0.00')}
                                    </AppText>{' '}
                                    {assetInfo.symbol}
                                </AppText>
                                <Pressable onPress={handleGoToTransfer} hitSlop={8}>
                                    <Icon
                                        icon="&#xe605;"
                                        size={proportStyles.fs12.fontSize}
                                        className="text-[--color-text-subtle]"
                                        style={{ transform: [{ rotate: '180deg' }] }}
                                    />
                                </Pressable>
                            </View>

                            <Pressable
                                className="flex-row items-center"
                                style={proportStyles.gap4}
                                onPress={() => unavailableCardRef.current?.open()}
                            >
                                <DashedUnderlineText
                                    subtle
                                    fontFamily="regular"
                                    style={proportStyles.fs12}
                                    containerStyle={styles.unavailableDash}
                                    dashColor={jsTheme[theme].colorTextSubtle}
                                >
                                    {t('internal_transfer_unavailable')}:
                                </DashedUnderlineText>
                                <AppText
                                    fontFamily="regular"
                                    className="text-[--color-text] font-[400]"
                                    style={proportStyles.fs12}
                                    useFontForAllLanguages
                                >
                                    {formatNumberWithCommasFixed2(unavailableBalance, '0.00')}{' '}
                                    {assetInfo.symbol}
                                </AppText>
                            </Pressable>
                        </View>

                        <TransferFormField
                            label={t('internal_transfer_memo_label')}
                            name="memo"
                            control={control}
                            errors={errors}
                            placeholder={t('internal_transfer_memo_placeholder')}
                            focusedField={focusedField}
                            onFocus={setFocusedField}
                            onBlur={() => setFocusedField(null)}
                            multiline
                            numberOfLines={4}
                            maxLength={MEMO_MAX_LENGTH}
                            showCount
                        />
                    </ScrollView>

                    <View style={proportStyles.ph20}>
                        <View style={[proportStyles.gap16, proportStyles.mb20]}>
                            <View className="flex-row items-center justify-between">
                                <AppText
                                    fontFamily="regular"
                                    className="text-[--color-text-subtle] font-[400]"
                                    style={proportStyles.fs14}
                                >
                                    {t('internal_transfer_estimated_arrival')}:
                                </AppText>
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text] font-[500]"
                                    style={proportStyles.fs16}
                                    useFontForAllLanguages
                                >
                                    {expectedArrival
                                        ? `${formatNumberWithCommasFixed2(expectedArrival) || '--'} ${assetInfo.symbol}`
                                        : '--'}
                                </AppText>
                            </View>
                            <View className="flex-row items-center justify-between">
                                <AppText
                                    fontFamily="regular"
                                    className="text-[--color-text-subtle] font-[400]"
                                    style={proportStyles.fs14}
                                >
                                    {t('internal_transfer_fee')}:
                                </AppText>
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text-green-deep] font-[500]"
                                    style={proportStyles.fs14}
                                >
                                    {t('internal_transfer_free')}
                                </AppText>
                            </View>
                        </View>

                        <AppButton
                            className="rounded-full"
                            style={styles.submitButton}
                            textStyle={styles.submitButtonText}
                            textClassName="font-semibold"
                            disabled={!canSubmitTransfer}
                            loading={submitting}
                            onPress={handleSubmitCheck}
                            type="contrast"
                        >
                            {t('internal_transfer_submit')}
                        </AppButton>
                    </View>
                </View>
            </TouchableWithoutFeedback>

            {/* 二次确认 */}
            <BottomCard ref={confirmCardRef} handleDismiss={handleConfirmDismiss}>
                <View style={proportStyles.pb16}>
                    <View
                        className="flex-row items-center justify-center"
                        style={[proportStyles.gap4, proportStyles.mb6]}
                    >
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs28}
                            useFontForAllLanguages
                        >
                            {formatNumberWithCommasFixed2(amount || 0, 6) || '0'}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[500]"
                            style={proportStyles.fs16}
                        >
                            {assetInfo.symbol}
                        </AppText>
                    </View>

                    <AppText
                        fontFamily="regular"
                        className="text-center text-[--color-text-subtle] font-[400]"
                        style={[proportStyles.fs12, proportStyles.mb32]}
                    >
                        {t('internal_transfer_confirm_amount')}
                    </AppText>

                    <View style={[proportStyles.gap24, proportStyles.mb24]}>
                        <InfoRow label={t('internal_transfer_recipient_method')}>
                            {recipientType === 'email'
                                ? t('internal_transfer_recipient_email')
                                : t('internal_transfer_recipient_uid')}
                        </InfoRow>
                        <InfoRow label={t('internal_transfer_recipient')}>
                            {recipientType === 'email' ? email : uid}
                        </InfoRow>
                        <InfoRow label={t('internal_transfer_asset_type')}>
                            {assetInfo.symbol}
                        </InfoRow>
                        <InfoRow label={t('internal_transfer_fee')} valueTone="success">
                            {t('internal_transfer_free')}
                        </InfoRow>
                        <InfoRow label={t('internal_transfer_actual_arrival')}>
                            {`${formatNumberWithCommasFixed2(expectedArrival || amount || 0, '0.00')} ${assetInfo.symbol}`}
                        </InfoRow>
                        {/* <InfoRow label={t('internal_transfer_estimated_arrival_time')}>
                            {t('internal_transfer_arrival_time_value')}
                        </InfoRow> */}
                    </View>

                    <View
                        className="flex-row items-center bg-[--color-bg-rh]"
                        style={[
                            proportStyles.gap6,
                            proportStyles.p8,
                            proportStyles.br8,
                            proportStyles.mb20,
                        ]}
                    >
                        <Tips size={proportStyles.w14.width} fill={fillColor} />
                        <AppText
                            fontFamily="regular"
                            className="flex-1 text-[--color-text-subtle] font-[400]"
                            style={proportStyles.fs12}
                        >
                            {t('internal_transfer_confirm_notice')}
                        </AppText>
                    </View>

                    <AppButton
                        className="rounded-full"
                        style={styles.submitButton}
                        textStyle={styles.submitButtonText}
                        textClassName="font-semibold"
                        loading={submitting}
                        onPress={handleConfirmSubmit}
                        type="contrast"
                    >
                        {t('internal_transfer_confirm_submit')}
                    </AppButton>
                </View>
            </BottomCard>

            {/* 结果弹窗 */}
            <BottomCard ref={resultCardRef} handleDismiss={handleResultDismiss}>
                <View style={[proportStyles.pb16, proportStyles.pt16]}>
                    <View className="items-center" style={proportStyles.mb38}>
                        <Image
                            source={
                                theme === 'dark'
                                    ? require('@/assets/images/assetselector/processing_dark.png')
                                    : require('@/assets/images/assetselector/processing_light.png')
                            }
                            style={styles.waitingIcon}
                        />
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[500]"
                            style={[proportStyles.fs16, proportStyles.mt12]}
                        >
                            {t('internal_transfer_processing')}
                        </AppText>
                    </View>

                    <View style={[proportStyles.gap24, proportStyles.mb28]}>
                        <InfoRow label={t('internal_transfer_recipient')}>
                            {transferResult?.recipient ?? '-'}
                        </InfoRow>
                        <InfoRow label={t('internal_transfer_asset_type')}>
                            {transferResult?.symbol ?? '-'}
                        </InfoRow>
                        <InfoRow label={t('internal_transfer_fee')} valueTone="success">
                            {t('internal_transfer_free')}
                        </InfoRow>
                        <InfoRow label={t('internal_transfer_actual_arrival')}>
                            {truncateDecimalTrimZero(transferResult?.amount || 0, 6) || '0'}{' '}
                            {transferResult?.symbol}
                        </InfoRow>
                        <InfoRow label={t('internal_transfer_estimated_arrival_time')}>
                            {t('internal_transfer_arrival_time_value')}
                        </InfoRow>
                    </View>

                    <AppButton
                        className="rounded-full"
                        style={styles.submitButton}
                        textStyle={styles.submitButtonText}
                        onPress={handleTransferResultClose}
                        type="withdraw"
                    >
                        {t('internal_transfer_ok')}
                    </AppButton>
                </View>
            </BottomCard>

            {/* 不可用余额详情 */}
            <BottomCard ref={unavailableCardRef}>
                <View style={proportStyles.pb16}>
                    <AppText
                        fontFamily="medium"
                        className="text-center text-[--color-text] font-[500]"
                        style={[proportStyles.fs16, proportStyles.mb24]}
                    >
                        {t('internal_transfer_unavailable_balance_detail')}
                    </AppText>

                    <View style={[proportStyles.gap20, proportStyles.mb34]}>
                        {unavailableRows.map((item) => (
                            <UnavailableBalanceRow
                                key={item.label}
                                label={item.label}
                                value={item.value}
                            />
                        ))}
                    </View>

                    <AppButton
                        className="rounded-full"
                        style={styles.submitButton}
                        textStyle={styles.submitButtonText}
                        onPress={() => unavailableCardRef.current?.close()}
                        type="contrast"
                    >
                        {t('internal_transfer_ok')}
                    </AppButton>
                </View>
            </BottomCard>

            {/* 风险提示 */}
            <ModalAlert
                visible={showRiskDialog}
                onClose={() => setShowRiskDialog(false)}
                containerStyle={styles.modalContainer}
                closeOnBackdrop={false}
            >
                <View style={[proportStyles.ph24, styles.modalTopSpace]}>
                    <View className="flex-col" style={styles.modalGap}>
                        <View className="flex-row items-center justify-center">
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[600]"
                                style={proportStyles.fs18}
                            >
                                {t('account_asset_withdraw_risk_title')}
                            </AppText>
                        </View>
                        <View className="flex-row">
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[400] leading-normal"
                                style={proportStyles.fs14}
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
                                onPress={() => setShowRiskDialog(false)}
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
                                    riskConfirmed.current = true
                                    setShowRiskDialog(false)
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

            {/* 2FA：与提现共用 Withdraw2FASheet */}
            <Withdraw2FASheet
                visible={show2FAModal}
                error={codeError2FA}
                loading={submitting}
                onCodeChange={get2FACodeValue}
                onConfirm={submitTransfer}
                onClose={handleClose2FAModal}
            />

            {/* 引导绑定 2FA */}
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
                            style={proportStyles.fs14}
                        >
                            {t('verification_bind_the_identity_tip')}
                        </AppText>
                    </View>
                    <View className="flex-row" style={proportStyles.gap12}>
                        <Pressable
                            className="flex-1 border border-[--color-text] items-center justify-center"
                            style={[proportStyles.h40, proportStyles.br10]}
                            onPress={() => bind2FACardRef.current?.close()}
                        >
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[500]"
                                style={proportStyles.fs16}
                            >
                                {t('colisting_general_btn_cancel')}
                            </AppText>
                        </Pressable>
                        <Pressable
                            className="flex-1 bg-[--btn-bg-color] items-center justify-center"
                            style={[proportStyles.h40, proportStyles.br10]}
                            onPress={() => {
                                bind2FACardRef.current?.close()
                                navigation.navigate('GoogleVerification')
                            }}
                        >
                            <AppText
                                fontFamily="medium"
                                className="text-[--bg-color] font-[500]"
                                style={proportStyles.fs16}
                            >
                                {t('common_settings')}
                            </AppText>
                        </Pressable>
                    </View>
                </View>
            </BottomCard>
        </>
    )
}

const styles = StyleSheet.create({
    tabPill: {
        borderRadius: 9999,
        minWidth: ps(48),
        alignItems: 'center',
    },
    unavailableDash: {
        alignSelf: 'center',
    },
    recipientLoading: {
        marginTop: -ps(8),
        marginBottom: ps(12),
    },
    recipientCardWrap: {
        marginTop: ps(0),
        marginBottom: ps(16),
        overflow: 'visible',
    },
    // 向外扩到 content padding 区域画投影，卡片本身仍与表单同宽
    // 输入框默认 mb=16，这里用负 margin 把「输入框→卡片」视觉间距收成 10
    recipientCardWrapCandidate: {
        marginHorizontal: -ps(8),
        paddingHorizontal: ps(8),
        paddingTop: 0,
        paddingBottom: ps(8),
        marginTop: ps(10) - ps(16),
        marginBottom: ps(8),
        overflow: 'visible',
    },
    amountDivider: {
        width: StyleSheet.hairlineWidth * 2,
        height: ps(12),
        borderRadius: 1,
    },
    submitButton: {
        height: proportionalVerticalScale(44),
    },
    submitButtonText: {
        fontSize: proportionalFontScale(16),
    },
    waitingIcon: {
        width: ps(60),
        height: ps(60),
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
    modalButtonText: {
        ...proportStyles.pv15,
        ...proportStyles.ph15,
    },
})
