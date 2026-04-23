import React, { forwardRef, useRef, useState, useImperativeHandle } from 'react'
import Icon from '@/components/Icon'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import { Pressable, View } from 'react-native'
import { useSelector } from 'react-redux'
import { useToast } from '@/hooks/useToast.jsx'
import { createStockContractOrder } from '@/api/contract.js'
import { calculateActualMargin } from '@/views/contract/utils'
import { useTranslation } from 'react-i18next'
import { proportStyles } from '@/styles/proportStyles'
import AppText from '@/components/AppText'

const ContractPositionSellDialog = forwardRef((props, ref) => {
    const contract = useSelector((state) => state.contract)
    const leverage = useSelector((state) => state.contract.contractUserConfig?.leverage)
    const currentContract = useSelector((state) => state.contract.currentContract)
    const toast = useToast()
    const { t } = useTranslation()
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
                // if (contract.contractOrderType === 'limit') {
                //     showdata.limitOrderChange && showdata.limitOrderChange() // 刷新当前委托列表
                //     showdata.posListChange && showdata.posListChange() // 刷新当前持仓
                // } else {
                //     showdata.posListChange && showdata.posListChange() // 刷新当前持仓
                // }
                showdata.limitOrderChange && showdata.limitOrderChange() // 刷新当前委托列表
                showdata.posListChange && showdata.posListChange()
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
        <BottomCard ref={bottomSheetRef}>
            <View className="flex-col" style={[proportStyles.gap20, proportStyles.mb20]}>
                <View className="flex-row items-center justify-between">
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text] font-[600]"
                        style={proportStyles.fs16}
                    >
                        {contract.contractOrderType === 'limit'
                            ? t('stonks_limit_order_sell')
                            : t('stonks_market_order_sell')}
                    </AppText>
                    {/* <Pressable onPress={() => bottomSheetRef.current?.close()}>
                        <Icon size={22} color="--color-text" icon="&#xe63e;" />
                    </Pressable> */}
                </View>
                <View className="flex-row items-center" style={proportStyles.gap8}>
                    <View
                        className="bg-[--color-text-down]"
                        style={[
                            proportStyles.pb2,
                            proportStyles.pt1,
                            proportStyles.ph4,
                            proportStyles.br4,
                        ]}
                    >
                        <AppText
                            fontFamily="medium"
                            className="text-[#fff] text-center font-[600]"
                            style={proportStyles.fs12}
                        >
                            {t('stonks_open_short')}
                        </AppText>
                    </View>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text] font-[500]"
                        style={[proportStyles.fs14, proportStyles.lh20]}
                    >
                        {currentContract?.symbol}
                    </AppText>

                    <View
                        style={[proportStyles.pv2, proportStyles.ph6, proportStyles.br4]}
                        className="bg-[--color-bg-perpetual-t16]"
                    >
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-perpetual] text-center font-[400]"
                            style={proportStyles.fs12}
                        >
                            {t('trade_pricelist_subtab_perpetual')}
                        </AppText>
                    </View>

                    <View
                        style={[proportStyles.ph6, proportStyles.pv2, proportStyles.br4]}
                        className={`bg-[--color-bg-orange-t12]`}
                    >
                        <AppText
                            fontFamily="medium"
                            style={proportStyles.fontSize12}
                            className={`text-[--color-text-down] font-[500]`}
                        >
                            {contract.contractUserConfig?.marginMode === 1
                                ? t('trade_charts_subtitle_riskreward_crossposition')
                                : t('trade_charts_subtitle_riskreward_isoposition')}
                            {leverage + 'X'}
                        </AppText>
                    </View>
                    {/* <AppText fontFamily="medium"
                        className="text-[--color-text-up] font-[500]"
                        style={[proportStyles.fs14, proportStyles.lh20]}
                    >
                        {contract.contractUserConfig?.marginMode === 1
                            ? t('trade_charts_subtitle_riskreward_crossposition')
                            : t('trade_charts_subtitle_riskreward_isoposition')}
                        {leverage + 'X'}
                    </AppText> */}
                </View>
                <View className="flex-col" style={proportStyles.gap8}>
                    <View className="flex-row items-center justify-between">
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-subtle] font-[400]"
                            style={proportStyles.fs14}
                        >
                            {t('commonall_enterfield_title_price')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs14}
                            useFontForAllLanguages
                        >
                            {contract.contractOrderType === 'limit'
                                ? contract.contractLimitOrderInfo?.price + 'USDT'
                                : t('swaptrade_modal_dialog_option_market')}
                        </AppText>
                    </View>
                    <View className="flex-row items-center justify-between">
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-subtle] font-[400]"
                            style={proportStyles.fs14}
                        >
                            {showdata.mode === 'amount'
                                ? t('commonall_enterfield_text_amount_ccy')
                                : t('commonall_enterfield_text_quantity')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs14}
                            useFontForAllLanguages
                        >
                            {(contract.contractOrderType === 'limit'
                                ? contract.contractLimitOrderInfo?.number
                                : contract.contractMarketOrderInfo?.number) +
                                (showdata.mode === 'amount'
                                    ? ' USDT'
                                    : ' ' + currentContract?.symbol.replace('USDT', ''))}
                        </AppText>
                    </View>
                    <View className="flex-row items-center justify-between">
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-subtle] font-[400]"
                            style={proportStyles.fs14}
                        >
                            {t('stonks_margin')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs14}
                            useFontForAllLanguages
                        >
                            {calculateActualMargin(
                                Number(showdata.totalAmount),
                                Number(leverage) || 1,
                            ).actualMargin + ' USDT'}
                        </AppText>
                    </View>
                </View>
            </View>
            <View className=" border-t border-[--color-background-primary100] pt-[20px] ">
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
