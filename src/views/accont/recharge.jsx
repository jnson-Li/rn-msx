import React, { useLayoutEffect, useState, useEffect, useCallback, useRef, use } from 'react'
import { View, Text, Image, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native'
import { getDepositAddress } from '@/api/us-trade.js'
import QRCode from 'react-native-qrcode-svg'
import { xcardRechargeRate } from '@/api/xcard'
import { RightArrow2, SuccessIcon2, Tips, HistoryIcon, CopyIcon2, SelectIcon } from '@/assets/icon'
import Icon from '@/components/Icon'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import Lightning from '@/assets/images/Lightning.png'
import ModalAlert from '@/components/ModalAlert'
import BottomCard from '@/components/BottomCard'
import { useTranslation } from 'react-i18next'
import BigNumber from 'bignumber.js'
import { truncateDecimalTrimZero, countdownTimer } from '@/utils/utils'
import { scale, verticalScale, moderateScale } from '@/utils/size-matters'
import { jsTheme } from '@/theme/jstheme'
import { useSelector } from 'react-redux'
import { useToast } from '@/hooks/useToast.jsx'

export default function rechargeScreen({ route, navigation }) {
    const [address, setAddress] = useState('') //设置选择的链
    const [minReciveMount, setMinReciveMount] = useState(false)
    const [receiveFreeInfo, setReceiveFreeInfo] = useState({})
    const [copySuccess, setCopySuccess] = useState(false)
    const BottomSendSpeedCardRef = useRef(null)
    const rechargeFeeCardRef = useRef(null)
    const theme = useSelector((state) => state.user.theme)
    const [countdown, setCountdown] = useState('10:00')
    const { t } = useTranslation()
    const toast = useToast()
    const rechargeInfo = route.params

    useLayoutEffect(() => {
        navigation.setOptions({
            title: t('commonall_column_tab_receive') + ' ' + rechargeInfo.name,
            headerRight: () => (
                <TouchableOpacity
                    onPress={() => {
                        // navigation.navigate('HistoryPop', {
                        //     name: t('stonks_receive_history'),
                        //     type: 'receive', // send:充币记录  receive:提币记录
                        // })
                        navigation.navigate('RechargeRecord')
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
    }, [navigation, rechargeInfo])

    const getAddress = () => {
        getDepositAddress()
            .then((res) => {
                console.log('[ getAddress ] >', res)
                if (res.extra.code == 0) {
                    const network = rechargeInfo.netWork
                    const address =
                        network === 'SOL'
                            ? res.data.sol_address
                            : network === 'TRON'
                              ? res.data.tron_address
                              : res.data.evm_address // ETH, BSC, Base 都用这个

                    setAddress(address)
                } else {
                    // showAlert(res.extra.msg, { type: 'error' })
                }
            })
            .catch((error) => {
                console.error('[ getDepositAddresserror ] >', error)
            })
        xcardRechargeRate().then((res) => {
            console.log('[ xcardRechargeRate ] >', res)
            if (res.extra.code === 0) {
                console.log('[ xcardRechargeRate ] > 2', res)
                setReceiveFreeInfo(res.data)
            }
        })
    }

    useEffect(() => {
        const countdown = countdownTimer(
            (remaining) => {
                // 每秒调用一次，传入剩余秒数
                setCountdown(countdown.getFormattedTime())
            },
            () => {
                // 倒计时完成时调用
                console.log('倒计时完成！')
            },
        )
        countdown.start()
        return () => {
            // 在组件卸载时清除计时器
            countdown.stop()
        }
    }, [])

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
            <View className="flex-1 px-3">
                {/* 倒计时 */}
                <View className="flex-col items-center gap-2 rounded-[12px] bg-[--color-border-header] px-5 py-2">
                    <Text className="text-center text-[12px] font-[400] leading-normal text-[--color-text-weak]">
                        {t('account_asset_deposit_security_notice')}
                    </Text>
                    <Text className="text-center text-[14px] font-[500] text-[--color-text]">
                        {t('account_asset_address_validity_period') + ' '}
                        {countdown}
                    </Text>
                </View>
                <View className="flex-row items-center justify-center py-6">
                    <View
                        className="border border-[--color-border-line] bg-[--color-background-primary100]"
                        style={[styles.Qrcodes]}
                    >
                        {address ? (
                            <View className="p-1 bg-white">
                                <QRCode
                                    value={address}
                                    size={scale(170)}
                                    style={styles.qrCode}
                                    logo={netWorkChain[rechargeInfo.netWork]}
                                    logoSize={scale(25)}
                                    logoBorderRadius={scale(25)}
                                    level="M"
                                />
                            </View>
                        ) : (
                            <ActivityIndicator size="small" color="#999" />
                        )}
                    </View>
                </View>
                <TouchableOpacity className="flex-row items-center gap-1 mb-3">
                    <Text
                        className="text-[14px] font-[400] text-[--color-text]"
                        style={styles.addressLabel}
                    >
                        {t('account_asset_address')}
                    </Text>
                    {/* <RightArrow2 size={scale(14)} /> */}
                </TouchableOpacity>
                <View className="flex-row items-center justify-between pb-3 gap-[20px] border-b border-[--color-border-line]">
                    <Text
                        style={{ fontSize: scale(16) }}
                        className=" flex-1 font-[600] text-[--color-text]"
                    >
                        {address}
                    </Text>
                    {copySuccess ? (
                        <View
                            className="bg-[--color-text-green] justify-center items-center rounded-full"
                            style={[styles.iconcontainer]}
                        >
                            <SuccessIcon2 size={scale(18)} />
                        </View>
                    ) : (
                        <TouchableOpacity
                            className="bg-[--color-text] justify-center items-center rounded-full"
                            style={[styles.iconcontainer]}
                            onPress={() => handleCopy(address)}
                        >
                            <CopyIcon2 size={scale(16)} />
                        </TouchableOpacity>
                    )}
                </View>
                <View className="flex-col gap-5 py-6">
                    {/* 网络 */}
                    <View className="flex-row items-center justify-between">
                        <View className="">
                            <Text className="text-[14px] font-[500] text-[--color-text]">
                                {t('account_asset_network')}
                            </Text>
                        </View>
                        <TouchableOpacity
                            hitSlop={10}
                            className="flex-row items-center gap-1"
                            onPress={() => navigation.goBack()}
                        >
                            <Image
                                source={netWorkChain[rechargeInfo.netWork]}
                                style={styles.chainIcon}
                            />
                            <Text className="text-[14px] font-[500] text-[--color-text]">
                                {rechargeInfo.netWork}
                            </Text>
                            <RightArrow2 size={scale(14)} />
                        </TouchableOpacity>
                    </View>
                    {/* 最小充值金额 */}
                    <View className="flex-row items-center justify-between">
                        <TouchableOpacity
                            hitSlop={10}
                            className="flex-row items-center gap-1"
                            onPress={handChangeVisibleMount}
                        >
                            <Text className="text-[14px] font-[500] text-[--color-text] leading-4 mb-1">
                                {t('stonks_minimum_receiving_amount')}
                            </Text>
                            <Tips size={scale(14)} />
                        </TouchableOpacity>
                        <View className="flex-row items-center gap-1">
                            <Text className="text-[14px] font-[500] text-[--color-text]">
                                0.01 {rechargeInfo.name}
                            </Text>
                        </View>
                    </View>
                    {/* 充值费率 */}
                    {rechargeInfo.name !== 'RWA' && (
                        <View className="flex-row items-center justify-between">
                            <TouchableOpacity
                                hitSlop={10}
                                className="flex-row items-center gap-1"
                                onPress={() => rechargeFeeCardRef.current?.open()}
                            >
                                <Text className="text-[14px] font-[500] text-[--color-text] leading-4 mb-1">
                                    {t('xcard_recharge_rate')}
                                </Text>
                                <Tips size={scale(14)} />
                            </TouchableOpacity>
                            <View className="flex-row items-center gap-1">
                                <Text className="text-[14px] font-[500] text-[--color-text]">
                                    {formatFeeDisplay(receiveFreeInfo.rate, receiveFreeInfo.fixFee)}
                                </Text>
                            </View>
                        </View>
                    )}
                    {/* 预估道长时速 */}
                    <View className="flex-row items-center justify-between">
                        <TouchableOpacity
                            hitSlop={10}
                            className="flex-row items-center gap-1 "
                            onPress={() => BottomSendSpeedCardRef.current.open()}
                        >
                            <Text className="text-[14px] font-[500] text-[--color-text] mb-1 leading-4">
                                {t('account_asset_estimated_arrival_time')}
                            </Text>
                            <Tips size={scale(14)} />
                        </TouchableOpacity>
                        <View className="flex-row items-center gap-1">
                            {/* 根据选择的链不同  到账时间不同 */}
                            {rechargeInfo.netWork === 'SOL'
                                ? Array.from({ length: 4 }).map((_, index) => (
                                      <Image
                                          key={'SOL' + index}
                                          source={Lightning}
                                          style={styles.lightningIcon}
                                      />
                                  ))
                                : Array.from({ length: 2 }).map((_, index) => (
                                      <Image
                                          key={'Other' + index}
                                          source={Lightning}
                                          style={styles.lightningIcon}
                                      />
                                  ))}
                        </View>
                    </View>
                    <Text className="text-[14px] text-[--color-text-subtle]">
                        *{t('stonks_deposit_network_token_warning')}
                    </Text>
                </View>
            </View>
            {/* 模态框 */}
            <ModalAlert
                visible={minReciveMount}
                onClose={handChangeVisibleMount}
                containerStyle={styles.modalContainer}
            >
                <View className="px-6" style={styles.modalTopSpace}>
                    <View className="flex-col" style={styles.modalGap}>
                        <View className="flex-row items-center justify-center">
                            <Text className="text-[--color-text] text-[18px] font-[500] leading-[18px]">
                                {t('account_asset_minimum_deposit')}
                            </Text>
                        </View>
                        <View className="flex-row">
                            <Text className="text-[--color-text] text-[14px] font-[400] leading-[20px]">
                                {t('account_asset_minimum_deposit_note')}
                            </Text>
                        </View>
                        <TouchableOpacity
                            className="flex-row justify-center border-[--color-background-primary100] border-t"
                            onPress={handChangeVisibleMount}
                        >
                            <Text
                                className=" text-[--color-text] text-[16px] font-[500] leading-[17px]"
                                style={styles.modalButtonText}
                            >
                                {t('account_asset_ok')}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </ModalAlert>
            <BottomCard ref={BottomSendSpeedCardRef} snapPoints={['65%']}>
                <View className="px-6">
                    <View className="flex-col gap-6 mt-6">
                        <Text className="text-[--color-text] font-[600] text-[18px] leading-6 text-center">
                            {t('account_asset_when_will_deposit_arrive')}
                        </Text>
                        <Text className="text-[--color-text] font-[600] text-[14px] leading-5">
                            {t('account_asset_common_reasons')}
                        </Text>
                        <Text className="text-[--color-text] font-[400] text-[14px] leading-5">
                            {t('account_asset_reason_1')}
                        </Text>
                        <Text className="text-[--color-text] font-[400] text-[14px] leading-5">
                            {t('account_asset_reason_2')}
                        </Text>
                        <Text className="text-[--color-text] font-[400] text-[14px] leading-5">
                            {t('account_asset_deposit_time_explanation')}
                        </Text>
                    </View>
                </View>
            </BottomCard>
            <BottomCard ref={rechargeFeeCardRef} snapPoints={['65%']}>
                <View className="px-6 py-8">
                    <View className="flex-col gap-6">
                        <Text className="text-center text-[18px] font-[600] text-[--color-text]">
                            {t('xcard_recharge_rate')}
                        </Text>
                        <Text className="text-[14px] leading-[20px] text-[--color-text]">
                            {t('xcard_recharge_fee_description')
                                .replace(
                                    '**${fee}%**',
                                    formatFeeDisplay(receiveFreeInfo.rate, receiveFreeInfo.fixFee),
                                )
                                .replace(
                                    '${fee}%',
                                    formatFeeDisplay(receiveFreeInfo.rate, receiveFreeInfo.fixFee),
                                )}
                        </Text>
                        <Text className="text-[14px] leading-[20px] text-[--color-text]">
                            {t('xcard_recharge_fee_exemption')}
                        </Text>
                        <Text className="text-[14px] leading-[20px] text-[--color-text]">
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
                        </Text>
                        <Text className="text-[14px] font-[400] text-[--color-text-subtle] leading-[20px]">
                            {t('xcard_fee_notice')}
                        </Text>
                    </View>
                </View>
            </BottomCard>
        </>
    )
}

const styles = StyleSheet.create({
    Qrcodes: {
        width: scale(200),
        height: scale(200),
        borderRadius: scale(20),
        // padding: 10
        justifyContent: 'center',
        alignItems: 'center',
    },
    qrCode: {
        flex: 1,
        padding: scale(10),
    },
    addressLabel: {
        lineHeight: Math.max(14, moderateScale(14, 0.2)),
        paddingBottom: verticalScale(2),
    },
    chainIcon: {
        width: scale(14),
        height: scale(14),
    },
    lightningIcon: {
        width: scale(20),
        height: scale(20),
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
    iconcontainer: {
        width: scale(32),
        height: scale(32),
        justifyContent: 'center',
        alignItems: 'center',
    },
})
