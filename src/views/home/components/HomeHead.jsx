import { useState, useEffect, useCallback, useRef } from 'react'
import LottieView from 'lottie-react-native'
import Icon from '@/components/Icon'
import { getStockhomeAssets } from '@/api/us-trade'
import { setShowBalance, setLoginOrRegister } from '@/store/slices/userslices'
import { useTranslation } from 'react-i18next'
import { useSelector, useDispatch } from 'react-redux'
import { InteractionManager, StyleSheet, View, Pressable, Platform } from 'react-native'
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
})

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

    const { theme, showBalance, isLoggedIn, userType, priceColorConfig } = useSelector(
        (state) => state.user,
    )
    const [displayValue, setDisplayValue] = useState('0.00')
    const [visible, setVisible] = useState(false)
    const [bindCardPopVisible, setBindCardPopVisible] = useState(false)
    const [bindCardPresentKey, setBindCardPresentKey] = useState(0)
    const [bindCardContentKey, setBindCardContentKey] = useState('xcard_bind_card_before_recharge')
    const xcardHasBindCardRef = useRef(null)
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
        const res = await getStockhomeAssets({ days: 90 })
        // console.log('[ 我的持仓首页 ] >', res.data)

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
    }, [setCurrentAmount])

    useEffect(() => {
        isMountedRef.current = true
        if (!isFocused) return
        xcardRechargeRate()
            .then((res) => {
                xcardHasBindCardRef.current = res?.data?.hasBindCard
            })
            .catch(() => {
                xcardHasBindCardRef.current = null
            })
        return () => {
            isMountedRef.current = false
        }
    }, [isFocused, refreshKey])

    useEffect(() => {
        if (!isLoggedIn) {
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

    const handleDeposit = useCallback(() => {
        if (userType?.userType === 1 || xcardHasBindCardRef.current) {
            navigation.navigate('SelectAssetScreen', { type: 'receive' })
            return
        }

        setBindCardContentKey('xcard_bind_card_before_recharge')
        setBindCardPresentKey((k) => k + 1)
        setBindCardPopVisible(true)
    }, [navigation, userType?.userType])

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
                                <Icon
                                    size={proportionalScale(16)}
                                    className="text-[--color-icon-subtle]"
                                    icon="&#xe6b6;"
                                />
                            ) : (
                                <EyeIcon size={proportionalScale(16)} />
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
                                {showBalance
                                    ? '******'
                                    : '$' + formatNumberWithCommasFixed2(displayValue, '0.00')}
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
                            >
                                <AppText style={styles.receiveButtonText} fontFamily="semibold">
                                    {t('commonall_column_tab_receive')}
                                </AppText>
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
