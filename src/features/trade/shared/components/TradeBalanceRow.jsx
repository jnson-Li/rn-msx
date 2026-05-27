import React from 'react'
import { Pressable, StyleSheet } from 'react-native'

import DepositIcon from '@/assets/icon/trade/DepositIcon'
import TradeInfoRow from '@/features/trade/shared/components/TradeInfoRow'
import { proportionalScale } from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)

export default function TradeBalanceRow({
    label,
    labelElement,
    value,
    showDeposit = false,
    onDepositPress,
    depositIconSize = 16,
}) {
    return (
        <TradeInfoRow
            label={label}
            labelElement={labelElement}
            value={value}
            style={styles.container}
            rightElement={
                showDeposit ? (
                    <Pressable
                        hitSlop={8}
                        onPress={onDepositPress}
                        style={styles.plusBtn}
                        className="items-center justify-center"
                    >
                        <DepositIcon size={scaleUp(depositIconSize)} />
                    </Pressable>
                ) : null
            }
        />
    )
}

const styles = StyleSheet.create({
    container: {
        marginBottom: scaleUp(0),
    },
    plusBtn: {
        width: scaleUp(16),
        height: scaleUp(16),
        borderRadius: scaleUp(11),
    },
})
