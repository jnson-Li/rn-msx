import React, { forwardRef, useEffect, useMemo, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import SettingRow from '@/components/SettingRow'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import { Pressable, Text, View } from 'react-native'
import { useSelector } from 'react-redux'
import { truncateDecimals } from '@/utils/utils.js'
import { useTranslation } from 'react-i18next'
const ContractMoneyRateDialog = forwardRef((props, ref) => {
    const { t } = useTranslation()
    const contractPublicInfo = useSelector((state) => state.contract.contractPublicInfo)
    const [unrealizedPnl, setUnrealizedPnl] = useState(0)
    useEffect(() => {
        setUnrealizedPnl(contractPublicInfo.pnlTotal)
    }, [contractPublicInfo.pnlTotal])
    return (
        <BottomCard ref={ref} snapPoints={['48%']}>
            <View className="flex-col gap-[12px] px-3 mb-[12px]">
                <SettingRow
                    leftContent={{
                        value: t('stonks_funding_rate'),
                        size: 'lg',
                        weight: 'bold',
                    }}
                    rightContent={{
                        icon: (
                            <Pressable onPress={() => ref.current?.close()}>
                                <Icon size={22} color="--color-text" icon="&#xe63e;" />
                            </Pressable>
                        ),
                    }}
                />

                <View className="flex-col gap-[8px]">
                    <SettingRow
                        leftContent={{
                            value: t('stonks_funding_rate_cap_and_floor'),
                            color: 'grey',
                        }}
                        rightContent={{ value: '0.375%/-0.375%', weight: 'bold' }}
                    />
                    <SettingRow
                        leftContent={{ value: t('stonks_funding_rate'), color: 'grey' }}
                        rightContent={{
                            value: contractPublicInfo?.fundingRate
                                ? contractPublicInfo?.fundingRate + '%'
                                : '--%',
                            weight: 'bold',
                        }}
                    />
                    <SettingRow
                        leftContent={{ value: t('stonks_unrealized_pnl'), color: 'grey' }}
                        rightContent={{
                            value: unrealizedPnl
                                ? truncateDecimals(unrealizedPnl, 2) + ' USD' //contractPublicInfo?.pnlTotal + ' USD'
                                : '--',
                            weight: 'bold',
                            color: 'green',
                        }}
                    />
                    <Text className="text-[--color-text] text-[14px] font-[400]">
                        {t('stonks_desc_text')}
                    </Text>
                </View>
            </View>
            <View className="px-3 border-t border-[--color-background-primary100] pt-[20px] ">
                <Button
                    title={t('commonall_filter_btn_apply')}
                    type="black"
                    isRounded
                    fontColor={'--bg-color'}
                    onPress={() => {
                        ref.current?.close()
                    }}
                ></Button>
            </View>
        </BottomCard>
    )
})

export default ContractMoneyRateDialog
