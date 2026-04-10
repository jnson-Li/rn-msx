import React, {
    forwardRef,
    useContext,
    useImperativeHandle,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react'
import Icon from '@/components/Icon'
import SettingRow from '@/components/SettingRow'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import { Pressable, Text, View } from 'react-native'
import { createStockContractOrder } from '@/api/contract.js'
import { useSelector, useDispatch } from 'react-redux'
import { updataContractPublicInfo } from '@/store/slices/contractslices.js'
import { useToast } from '@/hooks/useToast.jsx'
import { pubSub } from '@/views/contract/utils/pubsub'
import { calculateActualMargin } from '@/views/contract/utils'
import { useTranslation } from 'react-i18next'
import { scale } from '@/utils/size-matters'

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
                    if (contract.contractOrderType === 'limit') {
                        toast.show({
                            message: t('stonks_order_placed'),
                            // type: 'success',
                            // duration: 2000,
                            // position: 'top',
                            // offset: -80,
                        })
                    } else {
                        toast.show({
                            message: t('stonks_contract_trade_successful'),
                            // type: 'success',
                            // duration: 2000,
                            // position: 'top',
                            // offset: -80,
                        })
                    }
                } else {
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
                toast.show({
                    message: '合约交易失败',
                    // type: 'error',
                    // duration: 2000,
                    // position: 'top',
                    // offset: -80,
                })
            })
            .finally((err) => {
                console.log('err', err)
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
            bottomSheetRef.current?.open()
        },
    }))
    return (
        <BottomCard ref={bottomSheetRef} snapPoints={['40%']}>
            <View className="flex-col gap-[20px] px-3 mb-[20px]">
                <SettingRow
                    leftContent={{
                        value: contract.contractOrderType === 'limit' ? '限价单买入' : '市价单买入',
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
                    <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-text-up] rounded-[4px]">
                        <Text className="text-[#fff] text-center text-[12px] font-[600]">
                            {t('stonks_open_long')}
                        </Text>
                    </View>
                    <Text className="text-[--color-text] text-[14px] font-[500] leading-[20px] ">
                        {currentContract?.type === 1
                            ? currentContract?.symbol + 'USDT'
                            : currentContract?.symbol}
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
                            value: t('investment_price'),
                            color: 'grey',
                        }}
                        rightContent={{
                            value:
                                contract.contractOrderType === 'limit'
                                    ? contract.contractLimitOrderInfo?.price + ' USDT'
                                    : t('swaptrade_modal_dialog_option_market'),
                            weight: 'bold',
                        }}
                    />
                    <SettingRow
                        leftContent={{
                            value:
                                showdata.mode === 'amount'
                                    ? t('swaptrade_input_placeholder_label_total')
                                    : t('swaptrade_input_placeholder_label_amount'),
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
                        fontSize="14px"
                        fontWeight="400"
                    />
                    <SettingRow
                        leftContent={{
                            value: t('stonks_margin'),
                            color: 'grey',
                        }}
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
