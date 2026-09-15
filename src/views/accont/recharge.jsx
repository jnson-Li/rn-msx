import React, { useLayoutEffect, useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { View, Image, StyleSheet, ActivityIndicator, Pressable, ScrollView } from 'react-native'
import AppText from '@/components/AppText'
import { getDepositAddress } from '@/api/us-trade.js'
import { getLastInAcctType, updateLastAcctType } from '@/api/accont'
import QRCode from 'react-native-qrcode-svg'
import { xcardRechargeRate } from '@/api/xcard'
import { RightArrow2, SuccessIcon2, Tips, HistoryIcon, CopyIcon2, SelectIcon } from '@/assets/icon'
import Icon from '@/components/Icon'
import Button from '@/components/Button'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import Lightning from '@/assets/images/Lightning.png'
import ModalAlert from '@/components/ModalAlert'
import BottomCard from '@/components/BottomCard'
import { useTranslation } from 'react-i18next'
import BigNumber from 'bignumber.js'
import { truncateDecimalTrimZero /*, countdownTimer*/ } from '@/utils/utils'
import { proportStyles } from '@/styles/proportStyles'
import { jsTheme } from '@/theme/jstheme'
import { useSelector } from 'react-redux'
import { useToast } from '@/hooks/useToast.jsx'
import RechargeNotReceivedBanner from './components/RechargeNotReceivedBanner'

const ACCOUNT_TYPES = {
    FUNDING: 3,
    TRADING: 1,
}

const SELECTABLE_ACCOUNT_COINS = ['USDT', 'USDC']

const isKnownAccountType = (value) => {
    const n = Number(value)
    return n === ACCOUNT_TYPES.TRADING || n === ACCOUNT_TYPES.FUNDING
}

const canSelectRechargeAccount = (coinName) =>
    SELECTABLE_ACCOUNT_COINS.includes(String(coinName || '').toUpperCase())

export default function rechargeScreen({ route, navigation }) {
    const iconSize14 = proportStyles.w14.width
    const iconSize16 = proportStyles.w16.width
    const iconSize18 = proportStyles.w18.width
    const [address, setAddress] = useState('') //设置选择的链
    const [minReciveMount, setMinReciveMount] = useState(false)
    const [receiveFreeInfo, setReceiveFreeInfo] = useState({})
    const [copySuccess, setCopySuccess] = useState(false)
    const [refreshing, setRefreshing] = useState(false)
    const BottomSendSpeedCardRef = useRef(null)
    const rechargeFeeCardRef = useRef(null)
    const accountSelectCardRef = useRef(null)
    // const countdownRef = useRef(null)
    const copyTimerRef = useRef(null)
    const theme = useSelector((state) => state.user.theme)
    // const [countdown, setCountdown] = useState('10:00')
    const { t } = useTranslation()
    const toast = useToast()
    const rechargeInfo = route.params
    const isAccountEntry = isKnownAccountType(rechargeInfo?.accountType)
    const canSelectAccount = canSelectRechargeAccount(rechargeInfo?.name)
    const [accountType, setAccountType] = useState(() => {
        if (!canSelectAccount) return ACCOUNT_TYPES.TRADING
        return isAccountEntry ? Number(rechargeInfo.accountType) : ACCOUNT_TYPES.FUNDING
    })
    const accountOptions = useMemo(
        () => [
            { value: ACCOUNT_TYPES.FUNDING, label: t('xcard_funding_account') },
            { value: ACCOUNT_TYPES.TRADING, label: t('account_asset_trading_account') },
        ],
        [t],
    )
    const selectedAccountLabel =
        accountOptions.find((item) => item.value === accountType)?.label ||
        t('xcard_funding_account')

    useEffect(() => {
        let cancelled = false

        if (!canSelectAccount) {
            setAccountType(ACCOUNT_TYPES.TRADING)
            updateLastAcctType({ acctType: ACCOUNT_TYPES.TRADING }).catch(() => {})
            return () => {
                cancelled = true
            }
        }

        if (isAccountEntry) {
            const entryType = Number(rechargeInfo.accountType)
            updateLastAcctType({ acctType: entryType }).catch(() => {})
            return () => {
                cancelled = true
            }
        }

        getLastInAcctType()
            .then((res) => {
                if (cancelled) return
                if (res?.extra?.code === 0 && isKnownAccountType(res?.data?.acctType)) {
                    setAccountType(Number(res.data.acctType))
                }
            })
            .catch(() => {})

        return () => {
            cancelled = true
        }
    }, [canSelectAccount, isAccountEntry, rechargeInfo?.accountType])

    const handleSelectAccount = useCallback((nextType) => {
        accountSelectCardRef.current?.close()
        if (!canSelectAccount || nextType === accountType) return
        setAccountType(nextType)
        updateLastAcctType({ acctType: nextType }).catch(() => {})
    }, [accountType, canSelectAccount])

    useLayoutEffect(() => {
        navigation.setOptions({
            title: t('ipo_subscribe_deposit') + ' ' + rechargeInfo.name,
            headerRight: () => (
                <Pressable
                    onPress={() => {
                        // navigation.navigate('HistoryPop', {
                        //     name: t('stonks_receive_history'),
                        //     type: 'receive', // send:充币记录  receive:提币记录
                        // })
                        navigation.navigate('RechargeRecord')
                    }}
                    style={styles.headerRight}
                >
                    <HistoryIcon />
                </Pressable>
            ),
        })
    }, [navigation, rechargeInfo])

    const getAddress = () => {
        return Promise.all([
            getDepositAddress().then((res) => {
                if (res.extra.code == 0) {
                    const network = rechargeInfo.netWork
                    const address =
                        network === 'SOL'
                            ? res.data.sol_address
                            : network === 'TRON'
                              ? res.data.tron_address
                              : res.data.evm_address // ETH / BSC / Base / Robinhood 等 EVM 链
                    setAddress(address)
                }
            }),
            xcardRechargeRate().then((res) => {
                if (res.extra.code === 0) {
                    setReceiveFreeInfo(res.data)
                }
            }),
        ]).catch((error) => {
            console.error('[ getDepositAddresserror ] >', error)
        })
    }

    // const startCountdown = () => {
    //     if (countdownRef.current) {
    //         countdownRef.current.stop()
    //     }
    //     const timer = countdownTimer(
    //         () => {
    //             setCountdown(timer.getFormattedTime())
    //         },
    //         () => {
    //             console.log('倒计时完成！')
    //         },
    //     )
    //     countdownRef.current = timer
    //     timer.start()
    // }

    const handleRefresh = () => {
        if (refreshing) return
        setRefreshing(true)
        setAddress('')
        // startCountdown()
        getAddress().finally(() => {
            setRefreshing(false)
        })
    }

    // useEffect(() => {
    //     startCountdown()
    //     return () => {
    //         countdownRef.current?.stop()
    //     }
    // }, [])

    useEffect(() => {
        getAddress()
    }, [copySuccess])

    const handleCopy = (address) => {
        useCopyToClipboard(address).then(() => {
            toast.show({
                type: 'success',
                message: t('commonall_toast_text_copied'),
            })
            setCopySuccess(true)
            clearTimeout(copyTimerRef.current)
            copyTimerRef.current = setTimeout(() => setCopySuccess(false), 3000)
        })
    }

    const handChangeVisibleMount = useCallback(() => {
        setMinReciveMount(!minReciveMount)
    }, [minReciveMount])

    const netWorkChain = {
        SOL: require('@/assets/images/chain-logo/SOL.png'),
        ETH: require('@/assets/images/chain-logo/ETH.png'),
        BSC: require('@/assets/images/chain-logo/BSC.png'),
        Base: require('@/assets/images/chain-logo/Base.png'),
        TRON: require('@/assets/images/chain-logo/TRON.png'),
        Robinhood: require('@/assets/images/chain-logo/Robinhood.png'),
    }

    const coinLogo = {
        USDT: require('@/assets/images/chain-logo/USDT.png'),
        USDC: require('@/assets/images/chain-logo/USDC.png'),
        USDG: require('@/assets/images/chain-logo/USDG.png'),
        UC: require('@/assets/images/chain-logo/UC.jpg'),
    }

    const formatFeeDisplay = (rate, fixFee) => {
        const hasFixFee = fixFee != null && !new BigNumber(String(fixFee)).isZero()

        if (hasFixFee) {
            const parts = []
            if (rate != null) {
                parts.push(`${new BigNumber(String(rate)).times(100)}%`)
            }
            parts.push(`${new BigNumber(String(fixFee))} USDT`)
            return parts.join(' + ')
        }

        if (rate != null) {
            return `${new BigNumber(String(rate)).times(100)}%`
        }

        return ''
    }

    const calculateExample = (rate, fixFee, amount) => {
        const amt = new BigNumber(String(amount))
        const rateBn = rate != null ? new BigNumber(String(rate)) : new BigNumber(0)
        const fixBn =
            fixFee != null && !new BigNumber(String(fixFee)).isZero()
                ? new BigNumber(String(fixFee))
                : new BigNumber(0)
        const fee = amt.times(rateBn).plus(fixBn)
        const received = BigNumber.maximum(amt.minus(fee), 0)
        return {
            fee: truncateDecimalTrimZero(fee, 8),
            received: truncateDecimalTrimZero(received, 8),
        }
    }

    return (
        <>
            <ScrollView
                className="flex-1"
                contentContainerStyle={proportStyles.ph20}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                bounces={false}
                overScrollMode="never"
            >
                {/* 刷新 */}
                <RechargeNotReceivedBanner onRefresh={handleRefresh} refreshing={refreshing} />

                <View className="flex-row items-center justify-center" style={proportStyles.mb24}>
                    <View className=" bg-[--color-background-primary100]" style={[styles.Qrcodes]}>
                        {address ? (
                            <View className="p-3 bg-white" style={proportStyles.br16}>
                                <QRCode
                                    value={address}
                                    size={170}
                                    style={styles.qrCode}
                                    logo={coinLogo[rechargeInfo.name]}
                                    logoSize={25}
                                    logoBorderRadius={25}
                                    level="M"
                                />
                            </View>
                        ) : (
                            <ActivityIndicator size="small" color="#999" />
                        )}
                    </View>
                </View>
                {/* 倒计时 */}
                {/* <View
                    className="flex-col items-center bg-[--color-border-header]"
                    style={[
                        proportStyles.gap8,
                        proportStyles.br12,
                        proportStyles.ph20,
                        proportStyles.pv12,
                        proportStyles.mb24,
                    ]}
                >
                    <AppText
                        fontFamily="medium"
                        className="text-center font-[400] leading-normal text-[--color-text-weak]"
                        style={proportStyles.fs12}
                    >
                        {t('account_asset_deposit_security_notice')}
                    </AppText>
                    <AppText
                        fontFamily="medium"
                        className="text-center font-[500] text-[--color-text]"
                        style={proportStyles.fs14}
                        useFontForAllLanguages
                    >
                        {t('account_asset_address_validity_period') + ' '}
                        {countdown}
                    </AppText>
                </View> */}

                <Pressable
                    className="flex-row items-center"
                    style={[proportStyles.gap4, proportStyles.mb12]}
                >
                    <AppText
                        fontFamily="medium"
                        className="font-[400] text-[--color-text]"
                        style={[proportStyles.fs14, styles.addressLabel]}
                    >
                        {t('account_asset_address')}
                    </AppText>
                    {/* <RightArrow2 size={scale(14)} /> */}
                </Pressable>
                <View
                    className="flex-row items-center justify-between border-b border-[--color-border-line]"
                    style={[proportStyles.pb12, proportStyles.gap20]}
                >
                    <AppText
                        fontFamily="medium"
                        style={proportStyles.fs16}
                        className=" flex-1 font-[600] text-[--color-text]"
                        useFontForAllLanguages
                    >
                        {address}
                    </AppText>
                    {copySuccess ? (
                        <View
                            className="bg-[--color-text-green-deep] justify-center items-center rounded-full"
                            style={[styles.iconcontainer]}
                        >
                            <SuccessIcon2 size={iconSize18} />
                        </View>
                    ) : (
                        <Pressable
                            className="bg-[--color-text] justify-center items-center rounded-full"
                            style={[styles.iconcontainer]}
                            onPress={() => handleCopy(address)}
                        >
                            <CopyIcon2 size={iconSize16} />
                        </Pressable>
                    )}
                </View>
                <View className="flex-col" style={[proportStyles.gap20, proportStyles.pv24]}>
                    {/* 网络 */}
                    <View className="flex-row items-center justify-between">
                        <View className="">
                            <AppText
                                fontFamily="medium"
                                className="font-[500] text-[--color-text]"
                                style={proportStyles.fs14}
                            >
                                {t('account_asset_network')}
                            </AppText>
                        </View>
                        <Pressable
                            hitSlop={10}
                            className="flex-row items-center"
                            style={proportStyles.gap4}
                            onPress={() =>
                                navigation.navigate('selectNetworkScreen', {
                                    name: rechargeInfo.name,
                                    accountType,
                                })
                            }
                        >
                            <Image
                                source={netWorkChain[rechargeInfo.netWork]}
                                style={styles.chainIcon}
                            />
                            <View className="flex-row items-center" style={[proportStyles.gap4]}>
                                <View
                                    style={{
                                        justifyContent: 'flex-start',
                                    }}
                                >
                                    <AppText
                                        fontFamily="medium"
                                        className="font-[500] text-[--color-text]"
                                        style={[proportStyles.fs14]}
                                        useFontForAllLanguages
                                    >
                                        {rechargeInfo.netWork}
                                    </AppText>
                                </View>
                                <View style={[{ marginTop: 1 }]}>
                                    <RightArrow2 size={iconSize14} />
                                </View>
                            </View>
                        </Pressable>
                    </View>
                    {/* 充值账户 */}
                    <View className="flex-row items-center justify-between">
                        <AppText
                            fontFamily="medium"
                            className="font-[500] text-[--color-text]"
                            style={proportStyles.fs14}
                        >
                            {t('xcard_recharge_account')}
                        </AppText>
                        {canSelectAccount ? (
                            <Pressable
                                hitSlop={10}
                                className="flex-row items-center"
                                style={proportStyles.gap4}
                                onPress={() => accountSelectCardRef.current?.open()}
                            >
                                <AppText
                                    fontFamily="medium"
                                    className="font-[500] text-[--color-text]"
                                    style={proportStyles.fs14}
                                    useFontForAllLanguages
                                >
                                    {selectedAccountLabel}
                                </AppText>
                                <View style={[{ marginTop: 1 }]}>
                                    <RightArrow2 size={iconSize14} />
                                </View>
                            </Pressable>
                        ) : (
                            <AppText
                                fontFamily="medium"
                                className="font-[500] text-[--color-text]"
                                style={proportStyles.fs14}
                                useFontForAllLanguages
                            >
                                {t('account_asset_trading_account')}
                            </AppText>
                        )}
                    </View>
                    {/* 最小充值金额 */}
                    <View className="flex-row items-center justify-between">
                        <Pressable
                            hitSlop={10}
                            className="flex-row items-center"
                            style={proportStyles.gap4}
                            onPress={handChangeVisibleMount}
                        >
                            <AppText
                                fontFamily="medium"
                                className="font-[500] text-[--color-text]"
                                style={[proportStyles.fs14, proportStyles.lh16]}
                            >
                                {t('stonks_minimum_receiving_amount')}
                            </AppText>
                            <Tips size={iconSize14} />
                        </Pressable>
                        <View className="flex-row items-center" style={proportStyles.gap4}>
                            <AppText
                                fontFamily="medium"
                                className="font-[500] text-[--color-text]"
                                style={proportStyles.fs14}
                                useFontForAllLanguages
                            >
                                0.01 {rechargeInfo.name}
                            </AppText>
                        </View>
                    </View>
                    {/* 充值费率 */}
                    {/* {rechargeInfo.name !== 'RWA' && (
                        <View className="flex-row items-center justify-between">
                            <Pressable
                                hitSlop={10}
                                className="flex-row items-center"
                                style={proportStyles.gap4}
                                onPress={() => rechargeFeeCardRef.current?.open()}
                            >
                                <AppText
                                    fontFamily="medium"
                                    className="font-[500] text-[--color-text]"
                                    style={[proportStyles.fs14, proportStyles.lh16]}
                                >
                                    {t('xcard_recharge_rate')}
                                </AppText>
                                <Tips size={iconSize14} />
                            </Pressable>
                            <View className="flex-row items-center" style={proportStyles.gap4}>
                                <AppText
                                    fontFamily="medium"
                                    className="font-[500] text-[--color-text]"
                                    style={proportStyles.fs14}
                                    useFontForAllLanguages
                                >
                                    {formatFeeDisplay(receiveFreeInfo.rate, receiveFreeInfo.fixFee)}
                                </AppText>
                            </View>
                        </View>
                    )} */}
                    {/* 预估道长时速 */}
                    <View className="flex-row items-center justify-between">
                        <Pressable
                            hitSlop={10}
                            className="flex-row items-center"
                            style={proportStyles.gap4}
                            onPress={() => BottomSendSpeedCardRef.current.open()}
                        >
                            <AppText
                                fontFamily="medium"
                                className="font-[500] text-[--color-text]"
                                style={[proportStyles.fs14, proportStyles.lh16]}
                            >
                                {t('account_asset_estimated_arrival_time')}
                            </AppText>
                            <Tips size={iconSize14} />
                        </Pressable>
                        {/* 根据选择的链不同  到账时间不同 */}
                        <View className="flex-row items-center" style={proportStyles.gap4}>
                            {/* {rechargeInfo.netWork === 'SOL'
                                ? Array.from({ length: 4 }).map((_, index) => <LightningIcon />)
                                : Array.from({ length: 2 }).map((_, index) => <LightningIcon />)} */}
                            <AppText
                                fontFamily="medium"
                                className="font-[500] text-[--color-text]"
                                style={proportStyles.fs14}
                                useFontForAllLanguages
                            >
                                {t('account_asset_arrival_duration')}
                            </AppText>
                        </View>
                    </View>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-subtle]"
                        style={proportStyles.fs14}
                    >
                        *{t('stonks_deposit_network_token_warning')}
                    </AppText>
                </View>
            </ScrollView>
            {/* 模态框 */}
            <ModalAlert
                visible={minReciveMount}
                onClose={handChangeVisibleMount}
                containerStyle={styles.modalContainer}
            >
                <View style={[proportStyles.ph24, styles.modalTopSpace]}>
                    <View className="flex-col" style={styles.modalGap}>
                        <View className="flex-row items-center justify-center">
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[500]"
                                style={[proportStyles.fs18]}
                            >
                                {t('account_asset_minimum_deposit')}
                            </AppText>
                        </View>
                        <View className="flex-row">
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[400]"
                                style={[proportStyles.fs14, proportStyles.lh20]}
                            >
                                {t('account_asset_minimum_deposit_note')}
                            </AppText>
                        </View>
                        <View
                            style={{ marginHorizontal: -proportStyles.ph24.paddingHorizontal }}
                            className="flex-row border-[--color-border-line] border-t"
                        >
                            <Pressable
                                className="flex-row justify-center flex-1"
                                onPress={handChangeVisibleMount}
                            >
                                <AppText
                                    fontFamily="medium"
                                    className=" text-[--color-text] font-[500]"
                                    style={[proportStyles.fs16, styles.modalButtonText]}
                                >
                                    {t('account_asset_ok')}
                                </AppText>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </ModalAlert>
            <BottomCard ref={accountSelectCardRef} scrollEnabled={false} enableDynamicSizing>
                <View style={[proportStyles.mt8]}>
                    <AppText
                        fontFamily="medium"
                        className="text-center font-[600] text-[--color-text]"
                        style={[proportStyles.fs18, proportStyles.lh24]}
                    >
                        {t('xcard_recharge_account')}
                    </AppText>
                    {accountOptions.map((item) => {
                        const selected = item.value === accountType
                        return (
                            <Pressable
                                key={item.value}
                                className="flex-row items-center justify-between"
                                style={proportStyles.pv20}
                                onPress={() => handleSelectAccount(item.value)}
                            >
                                <AppText
                                    fontFamily="medium"
                                    className="font-[500] text-[--color-text]"
                                    style={proportStyles.fs16}
                                    useFontForAllLanguages
                                >
                                    {item.label}
                                </AppText>
                                {selected ? <SelectIcon size={iconSize16} /> : null}
                            </Pressable>
                        )
                    })}
                </View>
            </BottomCard>
            <BottomCard ref={BottomSendSpeedCardRef}>
                <View>
                    <View className="flex-col" style={[proportStyles.gap24, proportStyles.mt24]}>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[600] text-center"
                            style={[proportStyles.fs18, proportStyles.lh24]}
                        >
                            {t('account_asset_when_will_deposit_arrive')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[600]"
                            style={[proportStyles.fs14, proportStyles.lh20]}
                        >
                            {t('account_asset_common_reasons')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[400]"
                            style={[proportStyles.fs14, proportStyles.lh20]}
                            useFontForAllLanguages
                        >
                            {t('account_asset_reason_1')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[400]"
                            style={[proportStyles.fs14, proportStyles.lh20]}
                        >
                            {t('account_asset_reason_2')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[400]"
                            style={[proportStyles.fs14, proportStyles.lh20]}
                        >
                            {t('account_asset_deposit_time_explanation')}
                        </AppText>
                    </View>
                </View>
            </BottomCard>
            <BottomCard ref={rechargeFeeCardRef}>
                <View style={[proportStyles.pv32]}>
                    <View className="flex-col" style={proportStyles.gap24}>
                        <AppText
                            fontFamily="medium"
                            className="text-center font-[600] text-[--color-text]"
                            style={proportStyles.fs18}
                        >
                            {t('xcard_recharge_rate')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text]"
                            style={[proportStyles.fs14, proportStyles.lh20]}
                            useFontForAllLanguages
                        >
                            {t('xcard_recharge_fee_description')
                                .replace(
                                    '**${fee}%**',
                                    formatFeeDisplay(receiveFreeInfo.rate, receiveFreeInfo.fixFee),
                                )
                                .replace(
                                    '${fee}%',
                                    formatFeeDisplay(receiveFreeInfo.rate, receiveFreeInfo.fixFee),
                                )}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text]"
                            style={[proportStyles.fs14, proportStyles.lh20]}
                        >
                            {t('xcard_recharge_fee_exemption')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text]"
                            style={[proportStyles.fs14, proportStyles.lh20]}
                            useFontForAllLanguages
                        >
                            {t('xcard_calculation_example')
                                .replace(
                                    '${num}',
                                    calculateExample(
                                        receiveFreeInfo?.rate,
                                        receiveFreeInfo?.fixFee,
                                        100,
                                    ).fee,
                                )
                                .replace(
                                    '${num2}',
                                    calculateExample(
                                        receiveFreeInfo?.rate,
                                        receiveFreeInfo?.fixFee,
                                        1000,
                                    ).fee,
                                )
                                .replace(
                                    '${100 - num}',
                                    calculateExample(
                                        receiveFreeInfo?.rate,
                                        receiveFreeInfo?.fixFee,
                                        100,
                                    ).received,
                                )
                                .replace(
                                    '${1000 - num2}',
                                    calculateExample(
                                        receiveFreeInfo?.rate,
                                        receiveFreeInfo?.fixFee,
                                        1000,
                                    ).received,
                                )}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="font-[400] text-[--color-text-subtle]"
                            style={[proportStyles.fs14, proportStyles.lh20]}
                        >
                            {t('xcard_fee_notice')}
                        </AppText>
                    </View>
                </View>
            </BottomCard>
        </>
    )
}

const styles = StyleSheet.create({
    headerRight: {
        ...proportStyles.pt5,
        ...proportStyles.pl8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    Qrcodes: {
        width: 210,
        height: 210,
        ...proportStyles.br20,
        // padding: 10
        justifyContent: 'center',
        alignItems: 'center',
    },
    qrCode: {
        flex: 1,
        ...proportStyles.p10,
    },
    addressLabel: {
        ...proportStyles.lh14,
        ...proportStyles.pb2,
    },
    chainIcon: {
        ...proportStyles.wh14,
        marginTop: -1,
        borderRadius: 9999,
    },
    lightningIcon: {
        ...proportStyles.wh20,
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
    iconcontainer: {
        ...proportStyles.wh32,
        justifyContent: 'center',
        alignItems: 'center',
    },
})
