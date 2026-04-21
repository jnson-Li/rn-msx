import React, { useMemo, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

import AppText from '@/components/AppText'
import AppActionSheet from '@/components/AppActionSheet'
import ChooseIcon from '@/assets/icon/trade/ChooseIcon'
import Icon from '@/components/Icon'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

export default function TradeOrderTypeSelect({
    value,
    options,
    title,
    snapPoints = [32],
    onChange,
}) {
    const [isOpen, setIsOpen] = useState(false)
    const activeOption = useMemo(
        () => options.find((item) => item.value === value) || options[0],
        [options, value],
    )

    const handleSelect = (nextValue) => {
        onChange?.(nextValue)
        setIsOpen(false)
    }

    return (
        <>
            <Pressable
                onPress={() => setIsOpen(true)}
                style={styles.fieldCard}
                className="bg-[--color-background-primary50]"
            >
                <AppText
                    className="text-[--color-text]"
                    style={styles.fieldCardMainText}
                    fontFamily="regular"
                >
                    {activeOption?.label}
                </AppText>
                <Icon size={scaleUp(18)} className="text-[--color-text]" icon="&#xe62a;" />
            </Pressable>

            <AppActionSheet
                isOpen={isOpen}
                title={title}
                snapPoints={snapPoints}
                onClose={() => setIsOpen(false)}
            >
                {options.map((item) => {
                    const isSelected = item.value === activeOption?.value

                    return (
                        <Pressable
                            key={item.value}
                            onPress={() => handleSelect(item.value)}
                            style={styles.sheetOptionRow}
                        >
                            <View style={styles.sheetOptionLeft}>
                                <AppText
                                    className="text-[--color-text] font-[500]"
                                    style={styles.sheetOptionTitle}
                                    fontFamily="medium"
                                >
                                    {item.label}
                                </AppText>
                                {item.description ? (
                                    <AppText
                                        className="text-[--color-text-subtle]"
                                        style={styles.sheetOptionDesc}
                                        fontFamily="regular"
                                    >
                                        {item.description}
                                    </AppText>
                                ) : null}
                            </View>
                            {isSelected ? <ChooseIcon size={scaleUp(16)} /> : null}
                        </Pressable>
                    )
                })}
            </AppActionSheet>
        </>
    )
}

const styles = StyleSheet.create({
    fieldCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        minHeight: scaleUpVertical(44),
        borderRadius: scaleUp(8),
        paddingHorizontal: scaleUp(14),
        paddingVertical: scaleUpVertical(10),
        marginTop: scaleUpVertical(12),
    },
    fieldCardMainText: {
        fontSize: scaleUpFont(14),
        fontWeight: '500',
    },
    sheetOptionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        paddingHorizontal: scaleUp(16),
        paddingVertical: scaleUpVertical(14),
    },
    sheetOptionLeft: {
        flex: 1,
    },
    sheetOptionTitle: {
        fontSize: scaleUpFont(16),
        lineHeight: scaleUpFont(22),
    },
    sheetOptionDesc: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(18),
        marginTop: scaleUpVertical(2),
    },
})
