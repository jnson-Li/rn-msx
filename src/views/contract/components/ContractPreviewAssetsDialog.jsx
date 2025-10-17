import React, { forwardRef, useEffect, useMemo, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import SettingRow from '@/components/SettingRow'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import { Pressable, Text, View } from 'react-native'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { truncateDecimals } from '@/utils/utils.js'
import { pubSub } from '@/views/contract/utils/pubsub'

const ContractPreviewAssetsDialog = forwardRef(({ }, ref) => {
    const { t } = useTranslation()
    const contractPublicInfo = useSelector((state) => state.contract.contractPublicInfo)
    const [unrealizedPnl, setUnrealizedPnl] = useState(0)
    useEffect(() => {
        setUnrealizedPnl(contractPublicInfo.pnlTotal)
    }, [contractPublicInfo.pnlTotal])


    const handleBottomChanges = (visable) => {
        // let unsubscribe;
        // if (visable) {
        //     // 打开
        //     unsubscribe = pubSub.subscribe('ContractPreviewAssetsData', (data) => {
        //         console.log('ContractPreviewAssetsData', data)
        //     })
        // } else {
        //     // 关闭
        //     console.log('关闭时调用取消订阅');

        //     unsubscribe && unsubscribe()
        // }
    }
    return (
        <BottomCard ref={ref} snapPoints={['35%']} handleChanges={handleBottomChanges}>
            <View className="flex-col gap-[20px] px-3 mb-[20px]">
                <SettingRow
                    leftContent={{
                        value: t('stonks_contract_asset_overview'),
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
                        leftContent={{ value: t('stonks_margin_balance'), color: 'grey' }}
                        rightContent={{ value: contractPublicInfo?.balance, weight: 'bold' }}
                    />
                    <SettingRow
                        leftContent={{ value: t('stonks_unrealized_pnl'), color: 'grey' }}
                        rightContent={{
                            value: unrealizedPnl
                                ? truncateDecimals(unrealizedPnl, 2) + ' USD' //contractPublicInfo?.pnlTotal + ' USD'
                                : '--',
                            color: unrealizedPnl > 0 ? 'green' : unrealizedPnl < 0 ? 'red' : 'grey',
                            weight: 'bold',
                        }}
                    />
                    {/* <SettingRow
                        leftContent={{ value: '保证金', color: 'grey' }}
                        rightContent={{ value: '+0.38 USD', weight: 'bold', color: 'green' }}
                    /> */}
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

export default ContractPreviewAssetsDialog
