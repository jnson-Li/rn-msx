import React, {
    forwardRef,
    useCallback,
    useEffect,
    useImperativeHandle,
    useMemo,
    useRef,
    useState,
} from 'react'
import { StyleSheet, View } from 'react-native'
import { useIsFocused } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { useDispatch, useSelector } from 'react-redux'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import BottomCard from '@/components/BottomCard'
import { jsTheme } from '@/theme/jstheme'
import { proportStyles } from '@/styles/proportStyles'
import { pfs, ps } from '@/utils/size-matters'
import TouchableSwitch from '@/components/TouchableSwitch'
import { useToast } from '@/hooks/useToast.jsx'
import { queryUsStocksDetail, stockFeePreview, stockMySpotPos } from '@/api/us-trade.js'
import { futuresStockFeePreview } from '@/api/contract.js'
import { updateMsxFeePreference } from '@/api/user-preference'
import { setUserInfo } from '@/store/slices/userslices'
import { formatNumberWithCommasFixed2, truncateDecimals2 } from '@/utils/utils'
import BigNumber from 'bignumber.js'

const formatFeePercent = (fee) => {
    if (fee === null || fee === undefined || fee === '') return '--'
    const num = Number(fee)
    if (!Number.isFinite(num)) return '--'
    if (num === 0) return '0.000%'
    return `${truncateDecimals2(new BigNumber(fee).times(100), 3)}%`
}

function FeeDeductionToggle({ label, discountPercent, isChecked, onToggle, style, labelStyle, disabled = false }) {
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const isDark = theme === 'dark'
    const palette = isDark ? jsTheme.dark : jsTheme.light

    return (
        <View style={[styles.toggleRow, style]}>
            <View style={styles.toggleLeft}>
                <AppText
                    fontFamily="regular"
                    className="text-[--color-text-subtle]"
                    style={[styles.toggleLabel, labelStyle]}
                >
                    {label}
                </AppText>
                <View style={styles.discountBadge}>
                    <AppText
                        fontFamily="medium"
                        style={styles.discountText}
                        useFontForAllLanguages
                    >
                        {`${discountPercent}${t('trade_discount')}`}
                    </AppText>
                </View>
            </View>
            <TouchableSwitch
                containerWidth={36}
                containerHeight={20}
                toggleWidth={16}
                toggleHeight={16}
                travelDistance={18}
                // 暗色：开启白轨黑钮 / 关闭深灰轨白钮，保证对比度
                toggleColor={isDark ? (isChecked ? '#000000' : '#ffffff') : '#ffffff'}
                containerColor={
                    isDark
                        ? palette.colorBackgroundPrimary100
                        : palette.colorBackgroundPrimary300
                }
                activeColor={isDark ? '#ffffff' : '#000000'}
                isChecked={isChecked}
                onToggle={onToggle}
                disabled={disabled}
            />
        </View>
    )
}

const FeeDeductionSheet = forwardRef(
    (
        {
            symbol,
            displaySymbol,
            msxBalance,
            discountPercent,
            defaultEnabled = true,
            onConfirm,
            rate,
            isSpot = false,
            confirming = false,
            volPrecision = 2,
        },
        ref,
    ) => {
        const { t } = useTranslation()
        const bottomSheetRef = useRef(null)
        const [useMsxPay, setUseMsxPay] = useState(defaultEnabled)

        useImperativeHandle(
            ref,
            () => ({
                open: (nextEnabled) => {
                    // 二次确认：优先用传入的拟切换值，否则取当前状态的反值
                    setUseMsxPay(
                        typeof nextEnabled === 'boolean' ? nextEnabled : !defaultEnabled,
                    )
                    bottomSheetRef.current?.open()
                },
                close: () => bottomSheetRef.current?.close(),
            }),
            [defaultEnabled],
        )

        const handleConfirm = async () => {
            if (confirming) return
            const ok = await onConfirm?.(useMsxPay)
            if (ok !== false) {
                bottomSheetRef.current?.close()
            }
        }

        const renderFeeValue = (originalFee, discountedFee) => {
            const originalStyle = useMsxPay
                ? [proportStyles.fs14, styles.strikeFee]
                : proportStyles.fs14
            const discountedStyle = useMsxPay
                ? proportStyles.fs14
                : [proportStyles.fs14, styles.strikeFee]

            return (
                <View style={styles.feeValueRow}>
                    <AppText
                        fontFamily={useMsxPay ? 'regular' : 'medium'}
                        className={
                            useMsxPay ? 'text-[--color-text-subtle]' : 'text-[--color-text]'
                        }
                        style={originalStyle}
                        useFontForAllLanguages
                    >
                        {formatFeePercent(originalFee)}
                    </AppText>
                    <AppText
                        fontFamily={useMsxPay ? 'medium' : 'regular'}
                        className={
                            useMsxPay ? 'text-[--color-text]' : 'text-[--color-text-subtle]'
                        }
                        style={discountedStyle}
                        useFontForAllLanguages
                    >
                        {formatFeePercent(discountedFee)}
                    </AppText>
                </View>
            )
        }

        return (
            <BottomCard ref={bottomSheetRef} scrollEnabled={false}>
                <View>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text] font-[600] text-center"
                        style={[proportStyles.fs16, styles.title]}
                        useFontForAllLanguages
                    >
                        {`${displaySymbol || symbol}${isSpot ? '/USDT' : ''} ${t('trade_fee_rate_info')}`}
                    </AppText>

                    <FeeDeductionToggle
                        label={t('trade_use_msx_pay_fee')}
                        discountPercent={discountPercent}
                        isChecked={useMsxPay}
                        onToggle={(value) => {
                            if (confirming) return
                            setUseMsxPay(!value)
                        }}
                        style={styles.sheetRow}
                        disabled={confirming}
                    />

                    <View style={styles.sheetRow}>
                        <AppText
                            fontFamily="regular"
                            className="text-[--color-text-subtle]"
                            style={proportStyles.fs14}
                        >
                            {t('available')} MSX
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text]"
                            style={proportStyles.fs14}
                            useFontForAllLanguages
                        >
                            {formatNumberWithCommasFixed2(msxBalance, '--', volPrecision)} MSX
                        </AppText>
                    </View>

                    <View style={styles.sheetRow}>
                        <AppText
                            fontFamily="regular"
                            className="text-[--color-text-subtle]"
                            style={proportStyles.fs14}
                        >
                            {
                                isSpot ? t('trade_buy_order') : `Taker (${t('trade_taker')})`
                            }
                        </AppText>
                        {renderFeeValue(rate?.taker?.original, rate?.taker?.discounted)}
                    </View>

                    <View style={[styles.sheetRow, styles.lastRow]}>
                        <AppText
                            fontFamily="regular"
                            className="text-[--color-text-subtle]"
                            style={proportStyles.fs14}
                        >
                            {
                                isSpot ? t('trade_sell_order') : `Maker (${t('trade_maker')})`
                            }
                        </AppText>
                        {renderFeeValue(rate?.maker?.original, rate?.maker?.discounted)}
                    </View>

                    <AppButton
                        type="contrast"
                        className="rounded-full"
                        style={[proportStyles.h44, styles.btn]}
                        onPress={handleConfirm}
                        disabled={confirming}
                    >
                        {t('ok_component_okline_common_confirm')}
                    </AppButton>
                </View>
            </BottomCard>
        )
    },
)

FeeDeductionSheet.displayName = 'FeeDeductionSheet'

/**
 * 手续费抵扣完整控件：面板开关行 + 底部弹层。
 * 开关状态由父组件传入（如 userInfo.preference.useMsxFee），确认后通过 onChange 回传。
 *
 * @param {string} symbol - 交易对/标的
 * @param {string} [displaySymbol] - 弹层标题展示用 symbol
 * @param {boolean} [isSpot=false] - 是否现货
 * @param {number} [coType] - 合约类型：1-RWA，2-港股，3-币币
 * @param {boolean} [enabled=false] - 是否启用 MSX 抵扣（父组件传入）
 * @param {(enabled: boolean) => void} [onChange] - 弹层确认后回调
 */
const FeeDeduction = forwardRef(
    (
        {
            symbol,
            displaySymbol,
            isSpot = false,
            coType,
            enabled = false,
            onChange,
        },
        ref,
    ) => {
        const { t } = useTranslation()
        const toast = useToast()
        const dispatch = useDispatch()
        const isFocused = useIsFocused()
        const userInfo = useSelector((state) => state.user.userInfo)
        const sheetRef = useRef(null)
        const [confirming, setConfirming] = useState(false)

        const [msxBalance, setMsxBalance] = useState(null)
        const [rate, setRate] = useState(null)
        const [volPrecision, setVolPrecision] = useState(2)

        // BottomSheetModal 挂在全局 portal，页面跳转后仍会盖在新页面上；失焦时主动关闭
        useEffect(() => {
            if (!isFocused) {
                sheetRef.current?.close()
            }
        }, [isFocused])

        const discount = useMemo(() => {
            if (isSpot) {
                return '25%'
            }
            return '10%'
        }, [isSpot])

        // 弹窗打开前预拉 MSX 精度，避免打开后再等请求
        useEffect(() => {
            let cancelled = false
            queryUsStocksDetail('MSX')
                .then((res) => {
                    if (cancelled) return
                    setVolPrecision(res?.data?.volPrecision ?? 2)
                })
                .catch((error) => {
                    if (cancelled) return
                    console.warn('[FeeDeduction] queryUsStocksDetail MSX error >', error)
                })
            return () => {
                cancelled = true
            }
        }, [])

        const fetchRequestIdRef = useRef(0)

        const fetchSheetData = useCallback(() => {
            const requestId = ++fetchRequestIdRef.current

            stockMySpotPos({ symbol: '', userId: 1 })
                .then((res) => {
                    if (requestId !== fetchRequestIdRef.current) return
                    const items = res?.data?.items ?? []
                    const msxItem = items.find(
                        (item) => String(item?.symbol || '').toUpperCase() === 'MSX',
                    )
                    setMsxBalance(msxItem?.useBalance ?? msxItem?.balance ?? null)
                })
                .catch(() => {
                    if (requestId !== fetchRequestIdRef.current) return
                    setMsxBalance(null)
                })

            if (isSpot) {
                stockFeePreview()
                    .then((res) => {
                        if (requestId !== fetchRequestIdRef.current) return
                        const data = res?.data
                        setRate({
                            taker: {
                                original: data?.originalRate,
                                discounted: data?.discountedRate,
                            },
                            maker: {
                                original: data?.sellOriginalRate,
                                discounted: data?.sellDiscountedRate,
                            },
                        })
                    })
                    .catch(() => {
                        if (requestId !== fetchRequestIdRef.current) return
                        setRate(null)
                    })
            } else {
                const resolvedCoType = Number(coType)
                if (!symbol || !Number.isFinite(resolvedCoType)) {
                    setRate(null)
                } else {
                    futuresStockFeePreview({
                        symbol,
                        coType: resolvedCoType,
                    })
                        .then((res) => {
                            if (requestId !== fetchRequestIdRef.current) return
                            const data = res?.data
                            setRate({
                                taker: {
                                    original: data?.taker?.originalRate,
                                    discounted: data?.taker?.discountedRate,
                                },
                                maker: {
                                    original: data?.maker?.originalRate,
                                    discounted: data?.maker?.discountedRate,
                                },
                            })
                        })
                        .catch(() => {
                            if (requestId !== fetchRequestIdRef.current) return
                            setRate(null)
                        })
                }
            }
        }, [isSpot, symbol, coType])

        const openSheet = useCallback(() => {
            // 页面已跳走（如误触添加资金）时不再打开，避免弹窗盖到目标页
            if (!isFocused) return
            // 打开弹窗后再拉余额 / 费率
            fetchSheetData()
            // 点击入口开关：弹层预填拟切换状态（与当前相反）
            sheetRef.current?.open(!enabled)
        }, [enabled, fetchSheetData, isFocused])

        const handleConfirm = useCallback(
            async (nextEnabled) => {
                if (confirming) return false
                const value = Boolean(nextEnabled)
                setConfirming(true)
                try {
                    const res = await updateMsxFeePreference({ useMsxFee: value })
                    if (res?.extra?.code !== 0) {
                        toast?.show({
                            message: res?.extra?.msg || t('stonks_set_failed_retry'),
                            type: 'error',
                        })
                        return false
                    }

                    dispatch(
                        setUserInfo({
                            ...userInfo,
                            preference: {
                                ...(userInfo?.preference || {}),
                                useMsxFee: value,
                            },
                        }),
                    )
                    onChange?.(value)
                    toast?.show({
                        message: t(
                            value
                                ? 'trade_msx_fee_deduction_enabled'
                                : 'trade_msx_fee_deduction_disabled',
                        ),
                        type: 'success',
                    })
                    return true
                } catch (error) {
                    console.error('[ updateMsxFeePreference ] >', error)
                    toast?.show({
                        message: t('stonks_set_failed_retry'),
                        type: 'error',
                    })
                    return false
                } finally {
                    setConfirming(false)
                }
            },
            [confirming, dispatch, onChange, t, toast, userInfo],
        )

        useImperativeHandle(
            ref,
            () => ({
                getEnabled: () => enabled,
                open: openSheet,
            }),
            [enabled, openSheet],
        )

        return (
            <>
                <FeeDeductionToggle
                    label={t('trade_fee_discount')}
                    discountPercent={discount}
                    isChecked={enabled}
                    onToggle={openSheet}
                    style={styles.panelRow}
                    labelStyle={styles.panelLabel}
                />
                <FeeDeductionSheet
                    ref={sheetRef}
                    symbol={symbol}
                    displaySymbol={displaySymbol}
                    msxBalance={msxBalance}
                    discountPercent={discount}
                    defaultEnabled={enabled}
                    onConfirm={handleConfirm}
                    rate={rate}
                    isSpot={isSpot}
                    confirming={confirming}
                    volPrecision={volPrecision}
                />
            </>
        )
    },
)

FeeDeduction.displayName = 'FeeDeduction'

export { FeeDeduction, FeeDeductionSheet }
export default FeeDeduction

const styles = StyleSheet.create({
    panelRow: {
        marginBottom: ps(6),
    },
    panelLabel: {
        fontSize: pfs(13),
        lineHeight: pfs(18),
    },
    toggleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        paddingBottom: ps(10),
        paddingTop: ps(10),
    },
    toggleLabel: {
        fontSize: pfs(14),
    },
    toggleLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flexShrink: 1,
        marginRight: ps(12),
        gap: ps(6),
    },
    discountBadge: {
        backgroundColor: '#FEAE2B29',
        borderRadius: ps(4),
        paddingHorizontal: ps(4),
        paddingVertical: ps(2),
    },
    discountText: {
        color: '#EC980E',
        fontSize: pfs(10),
        lineHeight: pfs(14),
    },
    title: {
        marginBottom: ps(20),
    },
    sheetRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: ps(16),
    },
    lastRow: {
        marginBottom: ps(24),
    },
    feeValueRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: ps(6),
    },
    strikeFee: {
        textDecorationLine: 'line-through',
    },
    btn: {
        marginBottom: ps(8),
    },
})
