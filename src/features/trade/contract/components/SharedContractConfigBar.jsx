import React, { memo, useCallback } from 'react'
import { StyleSheet, View } from 'react-native'
import { useDispatch, useSelector } from 'react-redux'

import TradeContractConfigBar from '@/features/trade/contract/components/TradeContractConfigBar'
import { patchTradeContractConfig } from '@/store/slices/trade-contract-slice'
import { proportionalScale } from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)

function SharedContractConfigBar({ mode, symbol }) {
    const dispatch = useDispatch()
    const config = useSelector((state) => state.tradeContract.currentConfig)
    const contractType = mode === 'rwaContract' ? 1 : 3

    const handleMarginModeConfirm = useCallback(
        (nextMode) => {
            dispatch(patchTradeContractConfig({ marginMode: nextMode }))
        },
        [dispatch],
    )

    const handleLeverageConfirm = useCallback(
        (nextLeverage) => {
            dispatch(patchTradeContractConfig({ leverage: String(nextLeverage) }))
        },
        [dispatch],
    )

    return (
        <View style={styles.wrap}>
            <TradeContractConfigBar
                symbol={symbol}
                contractType={contractType}
                leverTypes={config?.leverTypes}
                marginMode={config?.marginMode ?? 1}
                leverage={config?.leverage ?? 1}
                onMarginModeConfirm={handleMarginModeConfirm}
                onLeverageConfirm={handleLeverageConfirm}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    wrap: {
        paddingHorizontal: scaleUp(16),
    },
})

export default memo(SharedContractConfigBar)
