import React, { forwardRef, useRef, useState, useCallback, useImperativeHandle } from 'react'
import Icon from '@/components/Icon'
import SettingRow from '@/components/SettingRow'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import { Pressable, Text, View } from 'react-native'
import { moderateScale, scale, verticalScale } from 'react-native-size-matters'
import { useSelector } from 'react-redux'
import { truncateDecimals } from '@/utils/utils.js'
import { useTranslation } from 'react-i18next'
import { pubSub } from '@/views/contract/utils/pubsub'
const ContractMoneyRateDialog = forwardRef((props, ref) => {
    const { t } = useTranslation()
    const [unrealizedPnl, setUnrealizedPnl] = useState(0)
    const [fundingRate, setFundingRate] = useState(0)
    const unsubscribeRef = useRef(null)
    const bottomSheetRef = useRef(null)

    const handleBottomChanges = useCallback((visable) => {
        if (visable) {
            // 打开
            unsubscribeRef.current = pubSub.subscribe('balanceData', (data) => {
                setUnrealizedPnl(data?.unrealizedPnL)
            })
        } else {
            // 关闭
            if (unsubscribeRef.current) {
                unsubscribeRef.current()
                console.log('打印', unsubscribeRef.current)
                unsubscribeRef.current = null
            }
        }
    })
    useImperativeHandle(ref, () => ({
        open: (fundingRate) => {
            setFundingRate(fundingRate)
            bottomSheetRef.current?.open()
        },
    }))
    return (
        <BottomCard ref={bottomSheetRef} snapPoints={['48%']} handleChanges={handleBottomChanges}>
            <View
                className="flex-col px-3"
                style={{ gap: scale(12), marginBottom: verticalScale(12) }}
            >
                <SettingRow
                    leftContent={{
                        value: t('stonks_funding_rate'),
                        size: 'lg',
                        weight: 'bold',
                    }}
                    rightContent={{
                        icon: (
                            <Pressable onPress={() => bottomSheetRef.current?.close()}>
                                <Icon
                                    size={moderateScale(22, 0.2)}
                                    color="--color-text"
                                    icon="&#xe63e;"
                                />
                            </Pressable>
                        ),
                    }}
                />

                <View className="flex-col" style={{ gap: scale(8) }}>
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
                            value: fundingRate ? fundingRate + '%' : '--%',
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
                            color: unrealizedPnl > 0 ? 'green' : unrealizedPnl < 0 ? 'red' : 'grey',
                        }}
                    />
                    <Text
                        className="text-[--color-text] font-[400]"
                        style={{ fontSize: moderateScale(14, 0.2) }}
                    >
                        {t('stonks_desc_text')}
                    </Text>
                </View>
            </View>
            <View
                className="px-3 border-t border-[--color-background-primary100]"
                style={{ paddingTop: verticalScale(20) }}
            >
                <Button
                    title={t('commonall_filter_btn_apply')}
                    type="black"
                    isRounded
                    fontColor={'#000000'}
                    style={{ backgroundColor: '#BCFF2F' }}
                    onPress={() => {
                        bottomSheetRef.current?.close()
                    }}
                ></Button>
            </View>
        </BottomCard>
    )
})

export default ContractMoneyRateDialog
