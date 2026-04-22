import React, { useEffect } from 'react'
import { View } from 'react-native'
// import TradingViewWebView from '@/views/tradingview/TradingViewWebView'
import { emitter } from '@/utils/bus'
import { pubSub } from '@/views/contract/utils/pubsub'
import { KLinePage } from '../../KLine'
import { useSelector } from 'react-redux'
import Button from '@/components/Button'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { scale, verticalScale } from '@/utils/size-matters'

export default function Stonk100Details({ onChangeTradePress, contractInfo }) {
    const { t } = useTranslation()
    const storeCurrentContract = useSelector((state) => state.contract.currentContract)
    const currentContract = contractInfo || storeCurrentContract
    const insets = useSafeAreaInsets()
    useEffect(() => {
        const unsubscribe = pubSub.subscribe('RealTimeData', (data) => {
            // console.log('RealTimeData', data);
            emitter.emit('kline', data)
            // dispatch(setGoodsRWA(data))
            // console.log('RealTimeDataRef.current', RealTimeDataRef.current)
        })
        return () => {
            unsubscribe()
        }
    }, [])
    return (
        <View style={{ flex: 1, paddingBottom: insets.bottom }}>
            {currentContract?.symbol && currentContract?.type ? (
                <KLinePage
                    key={`${currentContract.symbol}-${currentContract.type}`}
                    symbol={currentContract.symbol}
                    type={currentContract.type}
                    isContract={true}
                    pricePrecision={currentContract?.pricePrecision}
                />
            ) : (
                <View style={{ flex: 1 }} />
            )}
            <View
                className="border-t border-[--color-border-line]"
                style={{ paddingTop: verticalScale(16), paddingHorizontal: scale(16) }}
            >
                <Button
                    title={t('commonall_modal_btn_trade')}
                    // type="black"
                    isRounded
                    fontColor={'#000000'}
                    style={{ backgroundColor: '#BCFF2F' }}
                    onPress={() => {
                        onChangeTradePress()
                    }}
                ></Button>
            </View>
        </View>
    )
}
