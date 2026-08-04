import React from 'react'
import { StyleSheet } from 'react-native'

import AppText from '@/components/AppText'
import { HStack } from '@/components/ui'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

export default function TradeInfoRow({ label, labelElement, value, rightElement, style }) {
    return (
        <HStack className="items-center justify-between w-full" style={[styles.container, style]}>
            {labelElement != null ? (
                labelElement
            ) : (
                <AppText
                    className="text-[--color-text-subtle]"
                    style={styles.metaLabel}
                    fontFamily="regular"
                >
                    {label}
                </AppText>
            )}
            <HStack className="items-center" style={styles.right}>
                {value != null ? (
                    <AppText
                        className="text-[--color-text]"
                        style={styles.infoValue}
                        fontFamily="regular"
                        useFontForAllLanguages
                        numberOfLines={1}
                        ellipsizeMode="tail"
                    >
                        {value}
                    </AppText>
                ) : null}
                {rightElement}
            </HStack>
        </HStack>
    )
}

const styles = StyleSheet.create({
    container: {
        // marginBottom: scaleUp(6),
        overflow: 'hidden',
    },
    metaLabel: {
        flexShrink: 0,
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(18),
        marginRight: scaleUp(8),
    },
    right: {
        flex: 1,
        flexShrink: 1,
        minWidth: 0,
        gap: scaleUp(8),
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    infoValue: {
        flex: 1,
        flexShrink: 1,
        minWidth: 0,
        fontSize: scaleUpFont(12),
        fontWeight: '400',
        textAlign: 'right',
    },
})
