import React, { useMemo, useRef, useCallback, useLayoutEffect } from 'react'
import { View, TouchableOpacity, Image, Pressable } from 'react-native'
import AppText from '@/components/AppText'
import { Tips, RightArrow, HistoryIcon } from '@/assets/icon'
import { useSelector } from 'react-redux'
import BottomCard from '@/components/BottomCard'
import { useTranslation } from 'react-i18next'
import { proportStyles } from '@/styles/proportStyles'
export default function selectNetworkScreen({ route, navigation }) {
    const fillColor = useSelector((state) => (state.user.theme === 'light' ? '#000' : '#fff'))
    const selectNetWorkExplain = useRef(null)
    const { name, accountType } = route.params ?? {}
    const { t, i18n } = useTranslation()

    const slectNetWorkList = useMemo(() => {
        const allNetworks = [
            {
                netWork: 'SOL',
                subtitle: 'Solana',
                img: require('@/assets/images/chain-logo/SOL.png'),
                time: '≈3 ' + t('account_asset_minutes'),
            },
            {
                netWork: 'ETH',
                subtitle: 'Ethereum',
                img: require('@/assets/images/chain-logo/ETH.png'),
                time: '≈5 ' + t('account_asset_minutes'),
            },
            {
                netWork: 'BSC',
                subtitle: 'BNB Chain',
                img: require('@/assets/images/chain-logo/BSC.png'),
                time: '≈5 ' + t('account_asset_minutes'),
            },
            {
                netWork: 'Base',
                subtitle: 'Base Chain',
                img: require('@/assets/images/chain-logo/Base.png'),
                time: '≈5 ' + t('account_asset_minutes'),
            },
            {
                netWork: 'TRON',
                subtitle: 'TRONIX',
                img: require('@/assets/images/chain-logo/TRON.png'),
                time: '≈5 ' + t('account_asset_minutes'),
            },
        ]
        if (name === 'USDG') {
            return [
                {
                    netWork: 'Robinhood',
                    subtitle: 'Robinhood',
                    img: require('@/assets/images/chain-logo/Robinhood.png'),
                    time: '≈5 ' + t('account_asset_minutes'),
                },
            ]
        }
        if (name === 'UC') {
            return allNetworks.filter((item) => item.netWork === 'ETH')
        }
        if (name === 'USDC') {
            return allNetworks.filter((item) => item.netWork !== 'TRON')
        }
        return allNetworks
    }, [name, t])

    // 设置导航栏
    useLayoutEffect(() => {
        navigation.setOptions({
            headerRight: () => (
                <TouchableOpacity
                    onPress={() => {
                        // navigation.navigate('HistoryPop', {
                        //   name: t('stonks_receive_history'),
                        //   type: 'receive', // send:充币记录  receive:提币记录
                        // })
                        navigation.navigate('RechargeRecord')
                    }}
                    style={{
                        ...proportStyles.pt5,
                        ...proportStyles.pl8,
                        justifyContent: 'center',
                        alignItems: 'center',
                    }}
                >
                    <HistoryIcon />
                </TouchableOpacity>
            ),
        })
    }, [navigation])

    const handleSelectNetWork = useCallback(
        (item) => {
            // 跳转充值页面
            navigation.navigate('rechargeScreen', { name, netWork: item.netWork, accountType })
        },
        [accountType, name],
    )

    return (
        <>
            <View style={proportStyles.ph20}>
                <Pressable
                    style={[proportStyles.mt16, proportStyles.mb24]}
                    onPress={() => {
                        selectNetWorkExplain.current?.open()
                    }}
                >
                    <View
                        className="bg-[--color-border-header]"
                        style={[proportStyles.ph20, proportStyles.pv12, proportStyles.br12]}
                    >
                        <View
                            className="flex-row items-center"
                            style={[proportStyles.gap4, proportStyles.mb8]}
                        >
                            <View style={{ paddingBottom: i18n.language === 'en' ? 2 : 0 }}>
                                <Tips size={proportStyles.w14.width} fill={fillColor} />
                            </View>
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[600]"
                                style={[proportStyles.fs14]}
                            >
                                {t('account_asset_how_to_select_network')}
                            </AppText>
                        </View>
                        <View
                            className="flex-row items-center justify-between"
                            style={proportStyles.pv4}
                        >
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text-weak] font-[400]"
                                style={[proportStyles.fs12, { width: '90%' }]}
                            >
                                {t('account_asset_select_matching_network')}
                            </AppText>
                            <RightArrow size={proportStyles.w22.width} />
                        </View>
                    </View>
                </Pressable>
                <View className="flex-row items-center justify-between" style={proportStyles.mb20}>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-weak] font-[400]"
                        style={proportStyles.fs12}
                    >
                        {t('account_asset_network')}
                    </AppText>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-weak] font-[400]"
                        style={proportStyles.fs12}
                    >
                        {t('account_asset_arrival_time')}
                    </AppText>
                </View>
                {slectNetWorkList.map((item, index) => {
                    return (
                        <Pressable
                            className="flex-row items-center"
                            style={[proportStyles.gap12, proportStyles.mb24]}
                            key={`network-${index}`}
                            onPress={() => {
                                handleSelectNetWork(item)
                            }}
                        >
                            <Image source={item.img} style={styles.networkIcon} />
                            <View className="flex-row items-center justify-between flex-1">
                                <View className="flex-col" style={proportStyles.gap4}>
                                    <AppText
                                        fontFamily="medium"
                                        className="text-[--color-text] font-[500]"
                                        style={proportStyles.fs16}
                                    >
                                        {item.netWork}
                                    </AppText>
                                    <AppText
                                        fontFamily="medium"
                                        className="text-[--color-text-subtle] font-[400]"
                                        style={proportStyles.fs12}
                                    >
                                        {item.subtitle}
                                    </AppText>
                                </View>
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text] font-[600]"
                                    style={proportStyles.fs14}
                                    useFontForAllLanguages
                                >
                                    {item.time}
                                </AppText>
                            </View>
                        </Pressable>
                    )
                })}
            </View>
            <BottomCard ref={selectNetWorkExplain}>
                <View>
                    <View className="flex-col" style={[proportStyles.gap24, proportStyles.mt24]}>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[600] text-center"
                            style={[proportStyles.fs18]}
                        >
                            {t('account_asset_how_to_select_network')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[400]"
                            style={[proportStyles.fs14, proportStyles.lh20]}
                        >
                            {t('account_asset_network_selection_note')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[400]"
                            style={[proportStyles.fs14, proportStyles.lh20]}
                        >
                            {t('account_asset_small_test_tip')}
                        </AppText>
                    </View>
                </View>
            </BottomCard>
        </>
    )
}

const styles = {
    networkIcon: {
        ...proportStyles.w30,
        ...proportStyles.h30,
        borderRadius: 9999,
    },
}
