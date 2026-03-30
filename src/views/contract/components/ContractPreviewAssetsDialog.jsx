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
import { scale } from '@/utils/size-matters'

const ContractPreviewAssetsDialog = forwardRef(({}, ref) => {
    const { t } = useTranslation()
    const contractPublicInfo = useSelector((state) => state.contract.contractPublicInfo)
    const [assetData, setAssetData] = useState(null)
    const unsubscribeRef = useRef(null)

    const handleBottomChanges = (visable) => {
        if (visable) {
            // 打开
            unsubscribeRef.current = pubSub.subscribe('balanceData', (data) => {
                console.log('balanceData', data)
                setAssetData(data)
            })
        } else {
            // 关闭
            if (unsubscribeRef.current) {
                unsubscribeRef.current()
                console.log('打印', unsubscribeRef.current)
                unsubscribeRef.current = null
            }
        }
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
                                <Icon size={scale(22)} color="--color-text" icon="&#xe63e;" />
                            </Pressable>
                        ),
                    }}
                />

                <View className="flex-col gap-[8px]">
                    <SettingRow
                        leftContent={{ value: t('stonks_stock_account_balance'), color: 'grey' }}
                        rightContent={{ value: assetData?.accountBalance + ' USD', weight: 'bold' }}
                    />
                    <SettingRow
                        leftContent={{ value: t('stonks_available_balance'), color: 'grey' }}
                        rightContent={{
                            value: truncateDecimals(assetData?.availableBalance, 2) + ' USD',
                            weight: 'bold',
                        }}
                    />
                    <SettingRow
                        leftContent={{ value: t('stonks_unrealized_pnl'), color: 'grey' }}
                        rightContent={{
                            value: assetData?.unrealizedPnL
                                ? truncateDecimals(assetData?.unrealizedPnL, 2) + ' USD' //contractPublicInfo?.pnlTotal + ' USD'
                                : '0 USD',
                            color:
                                assetData?.unrealizedPnL > 0
                                    ? 'green'
                                    : assetData?.unrealizedPnL < 0
                                      ? 'red'
                                      : 'grey',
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
                    // type="black"
                    isRounded
                    fontColor={'#000000'}
                    style={{
                        backgroundColor: '#BCFF2F',
                    }}
                    onPress={() => {
                        ref.current?.close()
                    }}
                ></Button>
            </View>
        </BottomCard>
    )
})

export default ContractPreviewAssetsDialog
