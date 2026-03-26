import React, { useCallback, useState } from 'react'
import { View, Text, TouchableOpacity } from 'react-native'
import { Tips } from '@/assets/icon'
import Button from '@/components/Button'
import { useToast } from '@/hooks/useToast.jsx'
import ModalAlert from '@/components/ModalAlert'
import { useTranslation } from 'react-i18next'
import navigation from '@/navigation/navigation'
import AlignAndroidText from '@/components/AlignAndroidText'
import { scale, verticalScale } from '@/utils/size-matters'

export default function TradeHistoryScreen() {
    const [visible, setVisible] = useState(false)
    const toast = useToast()
    const { t } = useTranslation()

    const handleBalanceTips = useCallback(() => {
        setVisible(!visible)
    }, [visible])

    const handelClaim = useCallback(() => {
        // navigation.navigate('TestComponents')
        toast.show({
            message: t('account_asset_not_open_yet'),
            duration: 2000,
            position: 'bottom',
            bgColor: 'subtle',
            textColor: 'white',
            offset: 80,
        })
    }, [toast, t])

    return (
        <>
            <View className="flex-col gap-3">
                <View className="flex-row items-center gap-[4px]">
                    <AlignAndroidText className="text-[--color-text] font-[500] text-[16px] ">
                        {t('account_asset_staking')}
                    </AlignAndroidText>
                    <TouchableOpacity hitSlop={10} onPress={handleBalanceTips}>
                        <Tips size={scale(14)} />
                    </TouchableOpacity>
                </View>
                <View className="bg-[--color-border-header] rounded-[12px] border border-[--color-border-line] px-[16px] py-[12px]">
                    <Text className="text-[--color-text] font-[600] text-[14px] leading-[17px]">
                        {t('account_asset_staking_more_rewards')}
                    </Text>
                    <View className="flex-row justify-between mt-2">
                        <View className="flex-col gap-1">
                            <Text className="text-[--color-text-weak] font-[500] text-[12px] leading-[15px]">
                                {t('account_asset_total_staking')}
                            </Text>
                            <Text className="text-[--color-text-weak] font-[500] text-[12px] ">
                                {t('account_asset_stonks_amount')}
                            </Text>
                        </View>
                        <View style={{ width: '30%' }}>
                            <Button
                                type="yellow"
                                title={t('account_asset_claim')}
                                height={verticalScale(32)}
                                isRounded
                                fontColor={'#000000'}
                                onPress={handelClaim}
                            />
                        </View>
                    </View>
                </View>
            </View>
            <ModalAlert
                visible={visible}
                onClose={handleBalanceTips}
                containerStyle={{ borderRadius: scale(20) }}
            >
                <View
                    className="px-6"
                    style={{
                        paddingVertical: verticalScale(32),
                        paddingHorizontal: scale(32),
                    }}
                >
                    <View className="flex-col gap-3">
                        <View className="flex-row">
                            <Text className="text-[--color-text] text-[14px] font-[400] leading-[20px]">
                                {t('account_asset_staking_period_description')}
                            </Text>
                        </View>
                        <View className="flex-col gap-1">
                            <Text className="text-[--color-text] text-[14px] font-[400] leading-[20px]">
                                {t('account_asset_staking_lock_period')}
                            </Text>
                            <Text className="text-[--color-text] text-[14px] font-[400] leading-[20px]">
                                {t('account_asset_staking_end_date')}
                            </Text>
                        </View>
                    </View>
                </View>
            </ModalAlert>
        </>
    )
}
