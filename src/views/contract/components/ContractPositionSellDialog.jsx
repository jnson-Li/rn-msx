import React, { forwardRef, useEffect, useMemo, useRef, useState, useImperativeHandle } from 'react'
import Icon from '@/components/Icon'
import SettingRow from '@/components/SettingRow'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import { Pressable, Text, View } from 'react-native'
import { useSelector, useDispatch } from 'react-redux'
import { updataContractPublicInfo } from '@/store/slices/contractslices.js'
import { useToast } from '@/hooks/useToast.jsx'
import { createStockContractOrder } from '@/api/contract.js'
import { calculateActualMargin } from '@/views/contract/utils'
import { useTranslation } from 'react-i18next'
import { scale } from '@/utils/size-matters'

const ContractPositionSellDialog = forwardRef((props, ref) => {
    const contract = useSelector((state) => state.contract)
    const leverage = useSelector((state) => state.contract.contractUserConfig?.leverage)
    const currentContract = useSelector((state) => state.contract.currentContract)
    const toast = useToast()
    const { t } = useTranslation()
    const dispatch = useDispatch()

    const bottomSheetRef = useRef(null)
    const [showdata, setShowdata] = useState({
        mode: 'amount',
        totalAmount: 0,
    })
    const createSellOrder = (currentmode) => {
        let params = {
            symbol:
                contract.currentContract?.coType === 1
                    ? (contract.currentContract?.symbol || '').replace(/USDT$/, '')
                    : contract.currentContract?.symbol || '',
            orderType: contract.contractOrderType === 'limit' ? 1 : 2, // 1 限价单 2 市价单
            openType: 1, // 1 开仓 2 平仓
            marginMode: contract.contractUserConfig?.marginMode, // 保证金模式 1 全仓 2 逐仓
            side: 2,
            leverage: leverage || 1,
            coType: contract.currentContract?.type,
        }
        if (contract.contractOrderType === 'limit') {
            params = {
                ...params,
                price: Number(contract.contractLimitOrderInfo?.price),
            }
        }

        if (currentmode === 'amount') {
            params = {
                ...params,
                amt: showdata.totalAmount,
            }
        }

        if (currentmode === 'number') {
            params = {
                ...params,
                vol:
                    contract.contractOrderType === 'limit'
                        ? Number(contract.contractLimitOrderInfo?.number)
                        : Number(contract.contractMarketOrderInfo?.number),
            }
        }

        // 不需要了 根据后端返回的msg直接展示
        // if (
        //     calculateActualMargin(Number(showdata.totalAmount), Number(leverage) || 1)
        //         .actualMargin < 10
        // ) {
        //     toast.show({
        //         message: '最小交易量为:10USD',
        //         type: 'error',
        //         duration: 2000,
        //         position: 'top',
        //         offset: -80,
        //     })
        //     return
        // }

        createStockContractOrder(params)
            .then((res) => {
                // dispatch(updataContractPublicInfo({ PageIndex: 1, PageSize: 10000 }))
                if (res.extra.code === 0) {
                    if (contract.contractOrderType === 'limit') {
                        toast.show({
                            message: t('stonks_order_placed'),
                            type: 'success',
                            // duration: 2000,
                            // position: 'top',
                            // offset: -80,
                        })
                    } else {
                        toast.show({
                            message: t('stonks_contract_trade_successful'),
                            type: 'success',
                            // duration: 2000,
                            // position: 'top',
                            // offset: -80,
                        })
                    }
                } else {
                    console.log('合约交易失败', res)
                    toast.show({
                        message: res.extra.msg,
                        // type: 'error',
                        // duration: 2000,
                        // position: 'top',
                        // offset: -80,
                    })
                }
                if (contract.contractOrderType === 'limit') {
                    showdata.limitOrderChange && showdata.limitOrderChange() // 刷新当前委托列表
                } else {
                    showdata.posListChange && showdata.posListChange() // 刷新当前持仓
                }
            })
            .catch((error) => {
                console.log('合约交易失败', error, params)

                toast.show({
                    message: '合约交易失败',
                    // type: 'error',
                    // duration: 2000,
                    // position: 'top',
                    // offset: -80,
                })
            })
        showdata.setScroolValue && showdata.setScroolValue(0) // 重置滑块
        bottomSheetRef.current?.close()
    }

    useImperativeHandle(ref, () => ({
        open: (mode, totalAmount, setScroolValue, limitOrderChange, posListChange) => {
            setShowdata({
                mode,
                totalAmount,
                setScroolValue,
                limitOrderChange,
                posListChange,
            })
            // console.log('showdata', mode, totalAmount)

            bottomSheetRef.current?.open()
        },
    }))
    return (
        <BottomCard ref={bottomSheetRef} snapPoints={['40%']}>
            <View className="flex-col gap-[20px] px-3 mb-[20px]">
                <SettingRow
                    leftContent={{
                        value: contract.contractOrderType === 'limit' ? '限价单卖出' : '市价单卖出',
                        size: 'lg',
                        weight: 'bold',
                    }}
                    rightContent={{
                        icon: (
                            <Pressable onPress={() => bottomSheetRef.current?.close()}>
                                <Icon size={scale(22)} color="--color-text" icon="&#xe63e;" />
                            </Pressable>
                        ),
                    }}
                />
                <View className="flex-row items-center gap-[8px]">
                    <View
                        className={`pb-[2px] pt-[1px] px-[4px] bg-[--color-text-down] rounded-[4px]`}
                    >
                        <Text className="text-[#fff] text-center text-[12px] font-[600]">
                            {t('stonks_open_short')}
                        </Text>
                    </View>
                    <Text className="text-[--color-text] text-[14px] font-[500] leading-[20px] ">
                        {currentContract?.symbol}
                    </Text>
                    <Text className="text-[--color-text] text-[12px] font-[400] leading-[20px] ">
                        {t('commonall_filter_dropdown_perpetual')}
                    </Text>
                    <Text className="text-[--color-text-up] text-[14px] font-[500] leading-[20px] ">
                        {contract.contractUserConfig?.marginMode === 1
                            ? t('trade_charts_subtitle_riskreward_crossposition')
                            : t('trade_charts_subtitle_riskreward_isoposition')}
                        {leverage + 'X'}
                    </Text>
                </View>
                <View className="flex-col gap-[8px]">
                    <SettingRow
                        leftContent={{
                            value: t('commonall_enterfield_title_price'),
                            color: 'grey',
                        }}
                        rightContent={{
                            value:
                                contract.contractOrderType === 'limit'
                                    ? contract.contractLimitOrderInfo?.price + 'USD'
                                    : t('swaptrade_modal_dialog_option_market'),
                            weight: 'bold',
                        }}
                    />
                    <SettingRow
                        leftContent={{
                            value:
                                showdata.mode === 'amount'
                                    ? t('commonall_enterfield_text_amount_ccy')
                                    : t('commonall_enterfield_text_quantity'),
                            color: 'grey',
                        }}
                        rightContent={{
                            value:
                                (contract.contractOrderType === 'limit'
                                    ? contract.contractLimitOrderInfo?.number
                                    : contract.contractMarketOrderInfo?.number) +
                                (showdata.mode === 'amount'
                                    ? ' USDT'
                                    : ' ' + currentContract?.symbol.replace('USDT', '')),
                            weight: 'bold',
                        }}
                    />
                    <SettingRow
                        leftContent={{ value: t('stonks_margin'), color: 'grey' }}
                        rightContent={{
                            value:
                                calculateActualMargin(
                                    Number(showdata.totalAmount),
                                    Number(leverage) || 1,
                                ).actualMargin + ' USDT',
                            weight: 'bold',
                        }}
                    />
                </View>
            </View>
            <View className="px-3 border-t border-[--color-background-primary100] pt-[20px] ">
                <Button
                    title={t('commonall_enterfield_title_sell')}
                    type="red"
                    style={{ backgroundColor: '#FF5000' }}
                    isRounded
                    fontColor="--bg-color"
                    onPress={() => createSellOrder(showdata.mode)}
                ></Button>
            </View>
        </BottomCard>
    )
})

export default ContractPositionSellDialog
