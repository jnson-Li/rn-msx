import React, {
    forwardRef,
    useContext,
    useImperativeHandle,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react'
import AppText from '@/components/AppText'
import Icon from '@/components/Icon'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import { Pressable, View } from 'react-native'
import { createStockContractOrder } from '@/api/contract.js'
import { useSelector, useDispatch } from 'react-redux'
import { updataContractPublicInfo } from '@/store/slices/contractslices.js'
import { useToast } from '@/hooks/useToast.jsx'
import { pubSub } from '@/views/contract/utils/pubsub'
import { calculateActualMargin } from '@/views/contract/utils'
import { useTranslation } from 'react-i18next'
import { proportStyles } from '@/styles/proportStyles'

const ContractPositionBuyDialog = forwardRef((props, ref) => {
    const contract = useSelector((state) => state.contract)
    const leverage = useSelector((state) => state.contract.contractUserConfig?.leverage)
    const currentContract = useSelector((state) => state.contract.currentContract)
    const toast = useToast()
    const dispatch = useDispatch()
    const { t } = useTranslation()
    const bottomSheetRef = useRef(null)
    const [showdata, setShowdata] = useState({
        mode: 'amount',
        totalAmount: 0,
    })

    const createBuyOrder = (currentmode) => {
        let params = {
            symbol:
                contract.currentContract?.coType === 1
                    ? (contract.currentContract?.symbol || '').replace(/USDT$/, '')
                    : contract.currentContract?.symbol || '',
            orderType: contract.contractOrderType === 'limit' ? 1 : 2,
            openType: 1, // 1 开仓 2 平仓
            marginMode: contract.contractUserConfig?.marginMode, // 保证金模式 1 全仓 2 逐仓
            side: 1,
            leverage: leverage || 1, //杠杆倍数
            coType: currentContract?.type, // 合约类型 1 RWA合约 2 港股合约 3 加密货币合约
        }
        // 限价单必传
        if (contract.contractOrderType === 'limit') {
            params = {
                ...params,
                price: Number(contract.contractLimitOrderInfo?.price),
            }
        }
        // 金额还是数量
        if (currentmode === 'amount') {
            params = {
                ...params,
                amt: showdata.totalAmount, // 交易金额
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

        // 无论现价单还是市价单都需要判断最小交易量
        // 不需要了 根据后端返回的msg直接展示
        // if (
        //     showdata.totalAmount < 10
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
        console.log('params', params)

        createStockContractOrder(params)
            .then((res) => {
                if (res.extra.code === 0) {
                    console.log('[ res ] >', res)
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
                    showdata.resetSliderAndInput?.()
                } else {
                    console.log('[ res ] >', res)
                    toast.show({
                        message: res.extra.msg,
                        // type: 'error',
                        // duration: 2000,
                        // position: 'top',
                        // offset: -80,
                    })
                }

                showdata.limitOrderChange && showdata.limitOrderChange() // 刷新当前委托列表
                showdata.posListChange && showdata.posListChange()
            })
            .catch((error) => {
                toast.show({
                    message: '合约交易失败',
                    // type: 'error',
                    // duration: 2000,
                    // position: 'top',
                    // offset: -80,
                })
            })
            .finally((err) => {
                console.error('err', err)
            })
        bottomSheetRef.current?.close()
    }

    useImperativeHandle(ref, () => ({
        open: (mode, totalAmount, resetSliderAndInput, limitOrderChange, posListChange) => {
            setShowdata({
                mode,
                totalAmount,
                resetSliderAndInput,
                limitOrderChange,
                posListChange,
            })
            bottomSheetRef.current?.open()
        },
    }))
    return (
        <BottomCard ref={bottomSheetRef}>
            <View className="flex-col" style={[proportStyles.gap20, proportStyles.mb20]}>
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text] font-[600]"
                    style={proportStyles.fs16}
                >
                    {contract.contractOrderType === 'limit'
                        ? t('stonks_limit_order_buy')
                        : t('stonks_market_order_buy')}
                </AppText>
                <View className="flex-row items-center" style={proportStyles.gap8}>
                    <View
                        className="bg-[--color-text-up]"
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
                            {t('stonks_open_long')}
                        </AppText>
                    </View>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text] font-[500]"
                        style={[proportStyles.fs14, proportStyles.lh20]}
                    >
                        {currentContract?.type === 1
                            ? currentContract?.symbol + 'USDT'
                            : currentContract?.symbol}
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
                        className={`bg-[--color-bg-green-t12]`}
                    >
                        <AppText
                            fontFamily="medium"
                            useFontForAllLanguages
                            style={proportStyles.fontSize12}
                            className={`text-[--color-text-up] font-[500]`}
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
                            {t('investment_price')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs14}
                            useFontForAllLanguages
                        >
                            {contract.contractOrderType === 'limit'
                                ? contract.contractLimitOrderInfo?.price + ' USDT'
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
                                ? t('swaptrade_input_placeholder_label_total')
                                : t('swaptrade_input_placeholder_label_amount')}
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
                    title={t('swaptrade_token_detail_text_buy')}
                    type="green"
                    style={{ backgroundColor: '#00C805' }}
                    isRounded
                    fontColor="--bg-color"
                    onPress={() => createBuyOrder(showdata.mode)}
                ></Button>
            </View>
        </BottomCard>
    )
})

export default ContractPositionBuyDialog
