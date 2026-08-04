import { useState, useEffect, useCallback, useRef } from 'react'
import LottieView from 'lottie-react-native'
import Icon from '@/components/Icon'
import { getStockhomeAssets } from '@/api/us-trade'
import { setShowBalance, setLoginOrRegister, setUserType } from '@/store/slices/userslices'
import { getUserType } from '@/api/auth'
import { useTranslation } from 'react-i18next'
import { useSelector, useDispatch } from 'react-redux'
import {
    ActivityIndicator,
    InteractionManager,
    StyleSheet,
    View,
    Pressable,
    Platform,
} from 'react-native'
import { HStack, VStack } from '@/components/ui'
import AlignAndroidText from '@/components/AlignAndroidText'
import AppText from '@/components/AppText'
import DashedUnderlineText from './DashedUnderlineText'
import homeLogin from '@/assets/images/homeImgs/homeLogin.json'
import homeLogin_ligth from '@/assets/images/homeImgs/homeLogin_ligth.json'
import { useIsFocused } from '@react-navigation/native'
import { jsTheme } from '@/theme/jstheme'
import AppButton from '@/components/AppButton'
import translations from '@/views/login/components/code-info'
import DailyProfitSheet from './DailyProfitSheet'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import CardBindingPop from '@/views/accont/components/CardBindingPop'
import { xcardRechargeRate } from '@/api/xcard.js'
import EyeIcon from '@/assets/icon/home/EyeIcon'
import EyeCloseIcon from '@/assets/icon/home/EyeCloseIcon'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'

const styles = StyleSheet.create({
    guestImage: {
        width: '100%',
        height: proportionalVerticalScale(228),
    },
    guestTitle1: {
        fontSize: proportionalFontScale(26),
        lineHeight: proportionalFontScale(30),
    },
    guestTitle2: {
        fontSize: proportionalFontScale(20),
        lineHeight: proportionalFontScale(36),
    },
    authActions: {
        marginTop: proportionalVerticalScale(22),
        gap: proportionalScale(24),
        paddingHorizontal: proportionalScale(16),
    },
    authButton: {
        height: proportionalVerticalScale(40),
    },
    authButtonText: {
        fontSize: proportionalFontScale(14),
    },
    accountWrapper: {
        width: '100%',
        paddingHorizontal: proportionalScale(16),
    },
    balanceLabel: {
        fontSize: proportionalFontScale(13),
    },
    balanceHeaderRow: {
        marginTop: proportionalVerticalScale(16),
        // marginBottom: proportionalVerticalScale(4),
    },
    eyeIcon: {
        marginLeft: proportionalScale(4),
        // width: proportionalScale(20),
        height: proportionalScale(32),
        paddingRight: proportionalScale(20),
        alignItems: 'center',
        justifyContent: 'center',
        // backgroundColor: '#F5F5F5',
    },
    balanceValue: {
        fontSize: proportionalFontScale(28),
        letterSpacing: 0.8,
        // lineHeight: proportionalFontScale(36),
    },
    balanceValue2: {
        // fontSize: proportionalFontScale(14),
        // lineHeight: proportionalFontScale(20),
    },
    balanceRow: {
        gap: proportionalScale(8),
    },
    todayProfitRow: {
        marginTop: proportionalScale(8),
    },
    profitRightSpace: {
        marginRight: proportionalScale(8),
    },
    receiveButton: {
        paddingHorizontal: proportionalScale(16),
        paddingVertical: proportionalVerticalScale(8),
        borderRadius: proportionalScale(4),
    },
    receiveButtonText: {
        fontSize: proportionalFontScale(13),
        fontWeight: '600',
        lineHeight: proportionalFontScale(18),
    },
    receiveButtonLoading: {
        marginLeft: proportionalScale(4),
        // ActivityIndicator 的 size 在 iOS 上只认 small/large，缩到跟按钮文字一样高只能靠 transform
        width: proportionalScale(14),
        height: proportionalScale(14),
        transform: [{ scale: 0.7 }],
    },
})

// 请求被 PendingQueen 取消时 promise 永不 settle（request.js 里 `return new Promise(() => {})`），
// 等接口的地方必须自带超时，否则按钮会一直转圈
const withTimeout = (promise, ms) =>
    Promise.race([promise, new Promise((resolve) => setTimeout(resolve, ms))])

const normalizeUserType = (value) =>
    value === undefined || value === null || value === '' ? null : Number(value)

const formatCurrencyValue = (value, fallback = '$0.00') => {
    if (value === undefined || value === null || value === '') return fallback

    const numericValue = Number(value)
    if (!Number.isFinite(numericValue)) return fallback

    const sign = numericValue < 0 ? '-' : ''

    return `${sign}$${formatNumberWithCommasFixed2(Math.abs(numericValue), '0.00', 2)}`
}

const HomeHead = ({ navigation, refreshKey = 0 }) => {
    const dispatch = useDispatch()
    const isFocused = useIsFocused()
    const timerAccectRef = useRef(null) // 定时器引用
    const isMountedRef = useRef(true)
    const { t, i18n } = useTranslation()

    const { theme, showBalance, isLoggedIn, userType, userInfo, priceColorConfig } = useSelector(
        (state) => state.user,
    )
    const [displayValue, setDisplayValue] = useState('0.00')
    const [assetsLoading, setAssetsLoading] = useState(true)
    const [visible, setVisible] = useState(false)
    const [bindCardPopVisible, setBindCardPopVisible] = useState(false)
    const [bindCardPresentKey, setBindCardPresentKey] = useState(0)
    const [bindCardContentKey, setBindCardContentKey] = useState('xcard_bind_card_before_recharge')
    const xcardHasBindCardRef = useRef(null)
    // 每次进首页重新拉取的充值用户类型，1: 老用户 2: Xcard 用户
    const depositUserTypeRef = useRef(null)
    // 本次聚焦的充值判定请求，点按钮时若还没回来就等它
    const depositGateRef = useRef(null)
    const [depositChecking, setDepositChecking] = useState(false)
    const guestAnimationRef = useRef(null)
    const [guestAnimationLayoutReady, setGuestAnimationLayoutReady] = useState(false)

    const [currentAmount, setCurrentAmount] = useState({
        daily_change_percent: 0,
        daily_change_amount: 0,
        total_asset: 0,
    })
    const currentLang = i18n.language || 'en'
    const t_local = translations[currentLang] || translations.en
    const getStockMyAcctPos = useCallback(async () => {
        try {
            const res = await getStockhomeAssets({ days: 90 })

            if (res.extra.code == 0) {
                // if (res.data?.daily_change_amount == currentAmount?.daily_change_amount && 0 == currentAmount?.daily_change_percent) {
                //     return
                // }
                setCurrentAmount(res.data)
                const dayData = res.data?.asset_snapshots.map((item) => {
                    return {
                        day: item.date,
                        highTmp: Number(item.amount),
                    }
                })
                setDisplayValue(res.data?.total_asset)
            }
        } finally {
            setAssetsLoading(false)
        }
    }, [setCurrentAmount])

    // store 里的 userType 只在登录/注册时写入，且那次是未登录状态调的，冷启动复用 token 更是拿不到，
    // 会把老用户误判成需要绑卡，这里按 useDepositAction 的做法每次聚焦重新拉取
    const loadDepositGate = useCallback(() => {
        const typeReq = !userInfo?.email
            ? Promise.resolve()
            : getUserType({ email: userInfo.email })
                  .then((res) => {
                      if (res?.extra?.code !== 0) return
                      depositUserTypeRef.current = res?.data?.userType ?? null
                      // 同步回 store，资产页/交易账户页读的是同一份数据
                      dispatch(setUserType(res.data))
                  })
                  .catch(() => {})

        const rateReq = xcardRechargeRate()
            .then((res) => {
                xcardHasBindCardRef.current = res?.data?.hasBindCard
            })
            .catch(() => {
                xcardHasBindCardRef.current = null
            })

        const gate = Promise.all([typeReq, rateReq]).then(() => {})
        depositGateRef.current = gate
        return gate
    }, [dispatch, userInfo?.email])

    useEffect(() => {
        isMountedRef.current = true
        if (!isFocused) return

        if (!isLoggedIn || !userInfo?.email) {
            depositUserTypeRef.current = null
            xcardHasBindCardRef.current = null
            depositGateRef.current = null
        } else {
            loadDepositGate()
        }

        return () => {
            isMountedRef.current = false
        }
    }, [isFocused, isLoggedIn, userInfo?.email, loadDepositGate, refreshKey])

    useEffect(() => {
        if (!isLoggedIn) {
            setAssetsLoading(true)
            return
        }
        getStockMyAcctPos()

        if (isFocused && !timerAccectRef.current) {
            timerAccectRef.current = setInterval(() => {
                getStockMyAcctPos()
            }, 10000)
        } else if (isFocused && timerAccectRef.current) {
            clearInterval(timerAccectRef.current)
            timerAccectRef.current = setInterval(() => {
                if (isMountedRef.current) {
                    getStockMyAcctPos()
                }
            }, 10000)
        } else if (!isFocused && timerAccectRef.current) {
            clearInterval(timerAccectRef.current)
            timerAccectRef.current = null
        }
        return () => {
            if (timerAccectRef.current) {
                clearInterval(timerAccectRef.current)
                timerAccectRef.current = null
            }
        }
    }, [getStockMyAcctPos, isFocused, isLoggedIn, refreshKey])

    const handleDeposit = useCallback(async () => {
        if (depositChecking) return

        // 只有本次聚焦拉到的 userType 才可信：store 里那份是登录时以未登录态调接口拿的，
        // 可能不带 userType 或与登录后不一致，所以它只能当接口失败后的兜底，不能拿来抢答。
        // hasBindCard 为真已经足够放行，这种情况不必等 userType。
        if (!xcardHasBindCardRef.current && depositUserTypeRef.current === null) {
            setDepositChecking(true)
            try {
                await withTimeout(depositGateRef.current ?? loadDepositGate(), 8000)
            } finally {
                setDepositChecking(false)
            }
        }

        // 接口返回过字符串形式的 userType，严格 === 1 会漏判，统一转数字（与资金账户页一致）
        const depositUserType = normalizeUserType(
            depositUserTypeRef.current ?? userType?.userType,
        )

        if (depositUserType === 1 || xcardHasBindCardRef.current) {
            navigation.navigate('SelectAssetScreen', { type: 'receive' })
            return
        }

        setBindCardContentKey('xcard_bind_card_before_recharge')
        setBindCardPresentKey((k) => k + 1)
        setBindCardPopVisible(true)
    }, [depositChecking, loadDepositGate, navigation, userType?.userType])

    const playGuestAnimation = useCallback(() => {
        if (isLoggedIn) return

        guestAnimationRef.current?.reset?.()
        guestAnimationRef.current?.play?.()
    }, [isLoggedIn])

    useEffect(() => {
        if (isLoggedIn || !isFocused || !guestAnimationLayoutReady) {
            guestAnimationRef.current?.pause?.()
            return
        }

        let cancelled = false
        const task = InteractionManager.runAfterInteractions(() => {
            requestAnimationFrame(() => {
                if (cancelled) return
                playGuestAnimation()
            })
        })

        return () => {
            cancelled = true
            task.cancel?.()
            guestAnimationRef.current?.pause?.()
        }
    }, [guestAnimationLayoutReady, isFocused, isLoggedIn, playGuestAnimation, theme])

    const dailyChangeAmount = Number(currentAmount?.daily_change_amount) || 0
    const dailyChangePercent = Number(currentAmount?.daily_change_percent) || 0
    const dailyProfitColor =
        dailyChangeAmount < 0
            ? priceColorConfig?.downColor || '#FF5000'
            : dailyChangeAmount > 0
              ? priceColorConfig?.upColor || '#00C805'
              : jsTheme[theme].colorTextWeak
    const dailyProfitPercentColor =
        dailyChangePercent < 0
            ? priceColorConfig?.downColor || '#FF5000'
            : dailyChangePercent > 0
              ? priceColorConfig?.upColor || '#00C805'
              : jsTheme[theme].colorTextWeak
    const dailyEarningsDetail = currentAmount?.dailyEarningsDetail || {}
    return (
        <VStack className="w-full">
            {!isLoggedIn ? (
                <VStack className="items-center justify-center w-full ">
                    <LottieView
                        ref={guestAnimationRef}
                        source={theme === 'light' ? homeLogin_ligth : homeLogin}
                        style={styles.guestImage}
                        resizeMode="contain"
                        onLayout={() => {
                            setGuestAnimationLayoutReady(true)
                            requestAnimationFrame(() => {
                                playGuestAnimation()
                            })
                        }}
                        autoPlay
                        loop
                    />
                    {i18n.language == 'en' && (
                        <AppText
                            className="text-[--color-text] text-center text-[26px]"
                            style={[{ fontFamily: 'TestMartinaPlantijn' }, styles.guestTitle1]}
                        >
                            {t_local.stonks_decentralized_rwa_trading}
                        </AppText>
                    )}
                    <AppText
                        className="text-[--color-text] font-normal text-center"
                        style={[
                            styles.guestTitle2,
                            {
                                fontFamily: i18n.language == 'en' ? 'TestMartinaPlantijn' : '',
                                fontSize: proportionalFontScale(i18n.language == 'en' ? 20 : 24),
                            },
                        ]}
                    >
                        {t_local.stonks_quality_assets_flow}
                    </AppText>

                    <View
                        className="flex-row items-center justify-between w-full"
                        style={styles.authActions}
                    >
                        <AppButton
                            className="flex-1 rounded-full"
                            style={styles.authButton}
                            textStyle={styles.authButtonText}
                            textClassName="font-semibold"
                            onPress={() => {
                                dispatch(setLoginOrRegister('register'))
                                navigation.navigate('Login')
                            }}
                            type="green"
                        >
                            {t('commonall_modal_btn_sign_in')}
                        </AppButton>
                        <AppButton
                            className="flex-1 rounded-full"
                            style={styles.authButton}
                            textStyle={styles.authButtonText}
                            textClassName="font-semibold"
                            onPress={() => {
                                dispatch(setLoginOrRegister('login'))
                                navigation.navigate('Login')
                            }}
                            type="darkgray"
                        >
                            {t('commonall_modal_btn_log_in')}
                        </AppButton>
                    </View>
                </VStack>
            ) : (
                <View style={styles.accountWrapper}>
                    <HStack className="items-center w-full" style={styles.balanceHeaderRow}>
                        <AlignAndroidText
                            className="text-[--color-text-weak]"
                            style={styles.balanceLabel}
                            // fontWeight="medium"
                        >
                            {t('stonks_stock_account_balance')}
                        </AlignAndroidText>
                        <Pressable
                            hitSlop={8}
                            pressRetentionOffset={12}
                            onStartShouldSetResponder={() => true}
                            onMoveShouldSetResponder={() => true}
                            onResponderTerminationRequest={() => false}
                            onPress={(event) => {
                                event.stopPropagation?.()
                                dispatch(setShowBalance(!showBalance))
                            }}
                            style={styles.eyeIcon}
                        >
                            {showBalance ? (
                                <EyeCloseIcon size={proportionalScale(18)} />
                            ) : (
                                <EyeIcon size={proportionalScale(18)} />
                            )}
                        </Pressable>
                    </HStack>
                    <View
                        className="flex-row items-center justify-between w-full"
                        style={styles.balanceRow}
                    >
                        <VStack>
                            <AppText
                                className="text-[--color-text] font-semibold"
                                style={styles.balanceValue}
                                fontFamily="semibold"
                                useFontForAllLanguages
                            >
                                {assetsLoading
                                    ? '$--'
                                    : showBalance
                                      ? '******'
                                      : '$' +
                                        formatNumberWithCommasFixed2(displayValue, '0.00')}
                            </AppText>

                            <Pressable
                                className="flex-row items-center w-full"
                                style={styles.todayProfitRow}
                            >
                                <Pressable onPress={() => setVisible(true)}>
                                    <DashedUnderlineText
                                        // className="text-[--color-text]"
                                        style={{
                                            paddingBottom: Platform.OS === 'ios' ? 2 : 3,
                                        }}
                                    >
                                        {t('stonks_assets_today_earnings')}
                                    </DashedUnderlineText>
                                </Pressable>

                                <AppText
                                    className="ml-2"
                                    style={{
                                        color: showBalance
                                            ? jsTheme[theme].colorTextWeak
                                            : dailyProfitColor,
                                    }}
                                    useFontForAllLanguages
                                    fontFamily="medium"
                                >
                                    {showBalance
                                        ? '****'
                                        : dailyChangeAmount < 0
                                          ? '-$' +
                                            formatNumberWithCommasFixed2(
                                                Math.abs(dailyChangeAmount),
                                                '0.00',
                                            )
                                          : dailyChangeAmount > 0
                                            ? '+$' +
                                              formatNumberWithCommasFixed2(
                                                  dailyChangeAmount,
                                                  '0.00',
                                              )
                                            : '$' +
                                              formatNumberWithCommasFixed2(
                                                  dailyChangeAmount,
                                                  '0.00',
                                              )}
                                </AppText>
                                <AppText
                                    style={[
                                        styles.profitRightSpace,
                                        {
                                            color: showBalance
                                                ? jsTheme[theme].colorTextWeak
                                                : dailyProfitPercentColor,
                                        },
                                    ]}
                                    useFontForAllLanguages
                                    fontFamily="medium"
                                >
                                    {showBalance
                                        ? '**'
                                        : ` (${formatNumberWithCommasFixed2(
                                              currentAmount?.daily_change_percent,
                                              '0.00',
                                              2,
                                          )}%)`}
                                </AppText>
                            </Pressable>
                        </VStack>
                        <HStack className="items-center">
                            <Pressable
                                className="flex-row items-center bg-[#BCFF2F]"
                                style={styles.receiveButton}
                                onPress={handleDeposit}
                                disabled={depositChecking}
                            >
                                <AppText style={styles.receiveButtonText} fontFamily="semibold">
                                    {t('commonall_column_tab_receive')}
                                </AppText>
                                {depositChecking && (
                                    <ActivityIndicator
                                        size="small"
                                        color="#000000"
                                        style={styles.receiveButtonLoading}
                                    />
                                )}
                            </Pressable>
                        </HStack>
                    </View>
                </View>
            )}

            <CardBindingPop
                open={bindCardPopVisible}
                presentKey={bindCardPresentKey}
                onClose={() => setBindCardPopVisible(false)}
                onConfirm={() => {
                    setBindCardPopVisible(false)
                    navigation.navigate('BottomTabs', { screen: 'Wallet' })
                }}
                content={t(bindCardContentKey)}
            />
            <DailyProfitSheet
                isOpen={visible}
                onClose={() => setVisible(false)}
                startAsset={formatCurrencyValue(dailyEarningsDetail.startAsset)}
                startTime={dailyEarningsDetail.startTime || '--'}
                endAsset={formatCurrencyValue(dailyEarningsDetail.endAsset)}
                endTime={dailyEarningsDetail.endTime || '--'}
                netInflowAsset={formatCurrencyValue(dailyEarningsDetail.netInflow)}
                depositAmount={formatCurrencyValue(dailyEarningsDetail.deposit)}
                withdrawAmount={formatCurrencyValue(dailyEarningsDetail.withdraw)}
                otherAmount={formatCurrencyValue(dailyEarningsDetail.other)}
                todayProfit={formatCurrencyValue(
                    dailyEarningsDetail.todayEarnings ?? currentAmount?.daily_change_amount,
                )}
            />
        </VStack>
    )
}
export default HomeHead
