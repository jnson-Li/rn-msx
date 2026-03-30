import React, { use, useMemo, useRef, useCallback, useLayoutEffect } from 'react'
import { View, Text, TouchableOpacity, Image } from 'react-native'
import { Tips, RightArrow, HistoryIcon } from '@/assets/icon'
import { useSelector, useDispatch } from 'react-redux'
import BottomCard from '@/components/BottomCard'
import { useTranslation } from 'react-i18next'
import { scale, verticalScale } from '@/utils/size-matters'
export default function selectNetworkScreen({ route, navigation }) {
    const fillColor = useSelector((state) => (state.user.theme === 'light' ? '#000' : '#fff'))
    const selectNetWorkExplain = useRef(null)
    const { name } = route.params
    const { t } = useTranslation()

    const slectNetWorkList = useMemo(
        () => [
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
        ],
        [],
    )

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
    }, [navigation])

    const handleSelectNetWork = useCallback(
        (item) => {
            // 跳转充值页面
            navigation.navigate('rechargeScreen', { name, netWork: item.netWork })
        },
        [name],
    )

    return (
        <>
            <View className="px-3">
                <TouchableOpacity
                    className="mt-4 mb-6 "
                    onPress={() => {
                        selectNetWorkExplain.current?.open()
                    }}
                >
                    <View className="px-5 py-3 rounded-[12px] border border-[--color-border-line] bg-[--color-border-header]">
                        <View className="flex-row items-center gap-1 mb-2">
                            <Tips size={scale(14)} fill={fillColor} />
                            <Text
                                className="text-[--color-text] font-[600] text-[14px]"
                                style={{ lineHeight: verticalScale(14) }}
                            >
                                {t('account_asset_how_to_select_network')}
                            </Text>
                        </View>
                        <View className="flex-row items-center justify-between py-1">
                            <Text
                                className="text-[--color-text-weak] font-[400] text-[12px]"
                                style={{ width: '90%' }}
                            >
                                {t('account_asset_select_matching_network')}
                            </Text>
                            <RightArrow size={scale(22)} />
                        </View>
                    </View>
                </TouchableOpacity>
                <View className="flex-row items-center justify-between mb-5">
                    <Text className="text-[--color-text-weak] font-[400] text-[12px]">
                        {t('account_asset_network')}
                    </Text>
                    <Text className="text-[--color-text-weak] font-[400] text-[12px]">
                        {t('account_asset_arrival_time')}
                    </Text>
                </View>
                {slectNetWorkList.map((item, index) => {
                    return (
                        <TouchableOpacity
                            className="flex-row items-center gap-3 mb-6"
                            key={`network-${index}`}
                            onPress={() => {
                                handleSelectNetWork(item)
                            }}
                        >
                            <Image source={item.img} style={styles.networkIcon} />
                            <View className="flex-row items-center justify-between flex-1">
                                <View className="flex-col gap-1">
                                    <Text className="text-[--color-text] text-[16px] font-[500]">
                                        {item.netWork}
                                    </Text>
                                    <Text className="text-[--color-text-subtle] text-[12px] font-[400]">
                                        {item.subtitle}
                                    </Text>
                                </View>
                                <Text className="text-[--color-text] font-[600] text-[14px]">
                                    {item.time}
                                </Text>
                            </View>
                        </TouchableOpacity>
                    )
                })}
            </View>
            <BottomCard ref={selectNetWorkExplain} snapPoints={['40%']}>
                <View className="px-6">
                    <View className="flex-col gap-6 mt-6">
                        <Text className="text-[--color-text] font-[600] text-[18px] leading-5 text-center">
                            {t('account_asset_how_to_select_network')}
                        </Text>
                        <Text className="text-[--color-text] font-[400] text-[14px] leading-5">
                            {t('account_asset_network_selection_note')}
                        </Text>
                        <Text className="text-[--color-text] font-[400] text-[14px] leading-5">
                            {t('account_asset_small_test_tip')}
                        </Text>
                    </View>
                </View>
            </BottomCard>
        </>
    )
}

const styles = {
    networkIcon: {
        width: scale(30),
        height: scale(30),
        borderRadius: scale(999),
    },
}
