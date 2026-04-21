import React, { useCallback, useState } from 'react'
import { View, TouchableOpacity } from 'react-native'
import AppText from '@/components/AppText'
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
            // type: 'success',
            // offset: 80,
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
                    <AppText fontFamily="medium" className="text-[--color-text] font-[600] text-[14px] leading-[17px]">
                        {t('account_asset_staking_more_rewards')}
                    </AppText>
                    <View className="flex-row justify-between mt-2">
                        <View className="flex-col gap-1">
                            <AppText fontFamily="medium" className="text-[--color-text-weak] font-[500] text-[12px] leading-[15px]">
                                {t('account_asset_total_staking')}
                            </AppText>
                            <AppText fontFamily="medium" className="text-[--color-text-weak] font-[500] text-[12px] ">
                                {t('account_asset_stonks_amount')}
                            </AppText>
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
                            <AppText fontFamily="medium" className="text-[--color-text] text-[14px] font-[400] leading-[20px]">
                                {t('account_asset_staking_period_description')}
                            </AppText>
                        </View>
                        <View className="flex-col gap-1">
                            <AppText fontFamily="medium" className="text-[--color-text] text-[14px] font-[400] leading-[20px]">
                                {t('account_asset_staking_lock_period')}
                            </AppText>
                            <AppText fontFamily="medium" className="text-[--color-text] text-[14px] font-[400] leading-[20px]">
                                {t('account_asset_staking_end_date')}
                            </AppText>
                        </View>
                    </View>
                </View>
            </ModalAlert>
        </>
    )
}
