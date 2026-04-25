import React, { useEffect } from 'react'
import { View, StyleSheet } from 'react-native'
import { emitter } from '@/utils/bus'
import { pubSub } from '@/views/contract/utils/pubsub'
import { KLinePage } from '../../KLine'
import Button from '@/components/Button'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { scale, verticalScale } from '@/utils/size-matters'
import AppButton from '@/components/AppButton'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'
export default function Stonk100Details({ onChangeTradePress, contractInfo }) {
    const { t } = useTranslation()
    const currentContract = contractInfo
    const insets = useSafeAreaInsets()
    useEffect(() => {
        const unsubscribe = pubSub.subscribe(
            'RealTimeData',
            (data) => {
                // console.log('RealTimeData', data);
                emitter.emit('kline', data)
                // dispatch(setGoodsRWA(data))
                // console.log('RealTimeDataRef.current', RealTimeDataRef.current)
            },
            { immediate: false },
        )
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

            <AppButton
                style={styles.authButton}
                textStyle={styles.authButtonText}
                textClassName=""
                onPress={() => {
                    onChangeTradePress()
                }}
                type="darkdeal"
            >
                {t('commonall_modal_btn_trade')}
            </AppButton>
        </View>
    )
}
const styles = StyleSheet.create({
    authButton: {
        height: proportionalVerticalScale(44),
        marginHorizontal: proportionalVerticalScale(16),
        marginVertical: proportionalVerticalScale(16),
        borderRadius: proportionalVerticalScale(22),
    },
    authButtonText: {
        fontSize: proportionalFontScale(16),
        fontWeight: '500',
    },
})
