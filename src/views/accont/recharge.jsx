import React, { useLayoutEffect, useState, useEffect, useCallback, useRef } from 'react'
import { View, Text, Image, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native'
import { getDepositAddress } from '@/api/us-trade.js'
import QRCode from 'react-native-qrcode-svg'
import { RightArrow2, SuccessIcon2, Tips, HistoryIcon } from '@/assets/icon'
import Icon from '@/components/Icon'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import Lightning from '@/assets/images/Lightning.png'
import ModalAlert from '@/components/ModalAlert'
import BottomCard from '@/components/BottomCard'
import { useTranslation } from 'react-i18next'
export default function rechargeScreen({ route, navigation }) {
    const [address, setAddress] = useState('') //设置选择的链
    const [minReciveMount, setMinReciveMount] = useState(false)
    const [copySuccess, setCopySuccess] = useState(false)
    const BottomSendSpeedCardRef = useRef(null)

    const { t } = useTranslation()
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
                        paddingTop: 5,
                        paddingLeft: 8,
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
    }

    useEffect(() => {
        getAddress()
    }, [copySuccess])

    const handleCopy = (address) => {
        useCopyToClipboard(address).then(() => {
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

    return (
        <>
            <View className="flex-1 px-3">
                <View className="flex-row items-center justify-center py-6">
                    <View
                        className="border border-[--color-border-line] bg-[--color-background-primary100]"
                        style={[styles.Qrcodes]}
                    >
                        {address ? (
                            <View className="p-1 bg-white">
                                <QRCode
                                    value={address}
                                    size={170}
                                    style={{ flex: 1, padding: 10 }}
                                    logo={netWorkChain[rechargeInfo.netWork]}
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
                <TouchableOpacity className="flex-row items-center gap-1 mb-3">
                    <Text
                        className="text-[14px] font-[400] text-[--color-text]"
                        style={{ lineHeight: 14, paddingBottom: 2 }}
                    >
                        {t('account_asset_address')}
                    </Text>
                    <RightArrow2 size={14} />
                </TouchableOpacity>
                <View className="flex-row items-center justify-between pb-3 border-b border-[--color-border-line]">
                    <Text className="text-[16px] flex-1 font-[600] text-[--color-text]">
                        {address}
                    </Text>
                    {copySuccess ? (
                        <View
                            className="bg-[--color-text-green] justify-center items-center rounded-full"
                            style={[styles.iconcontainer]}
                        >
                            <SuccessIcon2 />
                        </View>
                    ) : (
                        <TouchableOpacity
                            className="bg-[--color-background-primary100] justify-center items-center rounded-full"
                            style={[styles.iconcontainer]}
                            onPress={() => handleCopy(address)}
                        >
                            <Icon
                                size={22}
                                icon="&#xe624;"
                                className="text-[--color-text-subtle]"
                            />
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
                                style={{ width: 14, height: 14 }}
                            />
                            <Text className="text-[14px] font-[500] text-[--color-text]">
                                {rechargeInfo.netWork}
                            </Text>
                            <RightArrow2 size={14} />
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
                            <Tips size={14} />
                        </TouchableOpacity>
                        <View className="flex-row items-center gap-1">
                            <Text className="text-[14px] font-[500] text-[--color-text]">
                                0.01 {rechargeInfo.name}
                            </Text>
                        </View>
                    </View>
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
                            <Tips size={14} />
                        </TouchableOpacity>
                        <View className="flex-row items-center gap-1">
                            {/* 根据选择的链不同  到账时间不同 */}
                            {rechargeInfo.netWork === 'SOL'
                                ? Array.from({ length: 4 }).map((_, index) => (
                                      <Image
                                          key={'SOL' + index}
                                          source={Lightning}
                                          style={{ width: 20, height: 20 }}
                                      />
                                  ))
                                : Array.from({ length: 2 }).map((_, index) => (
                                      <Image
                                          key={'Other' + index}
                                          source={Lightning}
                                          style={{ width: 20, height: 20 }}
                                      />
                                  ))}
                        </View>
                    </View>
                </View>
            </View>
            {/* 模态框 */}
            <ModalAlert
                visible={minReciveMount}
                onClose={handChangeVisibleMount}
                containerStyle={{ borderRadius: 20 }}
            >
                <View className="px-6" style={{ paddingTop: 32 }}>
                    <View className="flex-col" style={{ gap: 24 }}>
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
                                style={{ padding: 15 }}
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
        </>
    )
}

const styles = StyleSheet.create({
    Qrcodes: {
        width: 200,
        height: 200,
        borderRadius: 20,
        // padding: 10
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconcontainer: {
        width: 40,
        height: 40,
    },
})
