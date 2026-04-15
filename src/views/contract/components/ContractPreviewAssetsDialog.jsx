import React, { forwardRef, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import { Pressable, Text, View } from 'react-native'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { truncateDecimals } from '@/utils/utils.js'
import { pubSub } from '@/views/contract/utils/pubsub'
import { proportStyles } from '@/styles/proportStyles'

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

    const unrealizedPnlClass =
        assetData?.unrealizedPnL > 0
            ? 'text-[--color-text-up]'
            : assetData?.unrealizedPnL < 0
              ? 'text-[--color-text-down]'
              : 'text-[--color-text-subtle]'

    return (
        <BottomCard ref={ref} handleChanges={handleBottomChanges}>
            <View className="flex-col" style={[proportStyles.gap20, proportStyles.mb20]}>
                <View className="flex-row items-center justify-between">
                    <Text
                        className="text-[--color-text] font-[600]"
                        style={proportStyles.fs16}
                    >
                        {t('stonks_contract_asset_overview')}
                    </Text>
                    <Pressable onPress={() => ref.current?.close()}>
                        <Icon size={22} color="--color-text" icon="&#xe63e;" />
                    </Pressable>
                </View>

                <View className="flex-col" style={proportStyles.gap8}>
                    <View className="flex-row items-center justify-between">
                        <Text
                            className="text-[--color-text-subtle]"
                            style={proportStyles.fs14}
                        >
                            {t('stonks_stock_account_balance')}
                        </Text>
                        <Text
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs14}
                        >
                            {assetData?.accountBalance + ' USD'}
                        </Text>
                    </View>
                    <View className="flex-row items-center justify-between">
                        <Text
                            className="text-[--color-text-subtle]"
                            style={proportStyles.fs14}
                        >
                            {t('stonks_available_balance')}
                        </Text>
                        <Text
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs14}
                        >
                            {truncateDecimals(assetData?.availableBalance, 2) + ' USD'}
                        </Text>
                    </View>
                    <View className="flex-row items-center justify-between">
                        <Text
                            className="text-[--color-text-subtle]"
                            style={proportStyles.fs14}
                        >
                            {t('stonks_unrealized_pnl')}
                        </Text>
                        <Text
                            className={`font-[600] ${unrealizedPnlClass}`}
                            style={proportStyles.fs14}
                        >
                            {assetData?.unrealizedPnL
                                ? truncateDecimals(assetData?.unrealizedPnL, 2) + ' USD'
                                : '0 USD'}
                        </Text>
                    </View>
                </View>
            </View>
            <View
                className="border-t border-[--color-background-primary100]"
                style={proportStyles.pt20}
            >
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
