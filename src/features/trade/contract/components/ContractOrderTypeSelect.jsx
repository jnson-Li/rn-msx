import React, { useMemo, useRef } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'

import AppText from '@/components/AppText'
import BottomCard from '@/components/BottomCard'
import ChooseIcon from '@/assets/icon/trade/ChooseIcon'
import Icon from '@/components/Icon'
import { useBottomSheetArrowAnimation } from '@/features/trade/contract/hooks/useBottomSheetArrowAnimation'
import { proportStyles } from '@/styles/proportStyles'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

export default function ContractOrderTypeSelect({ value, options, title, onChange }) {
    const sheetRef = useRef(null)
    const { animatedStyle, openArrow, syncArrow } = useBottomSheetArrowAnimation()
    const activeOption = useMemo(
        () => options.find((item) => item.value === value) || options[0],
        [options, value],
    )

    const handleSelect = (nextValue) => {
        onChange?.(nextValue)
        sheetRef.current?.close()
    }

    return (
        <>
            <Pressable
                onPress={() => {
                    openArrow()
                    sheetRef.current?.open()
                }}
                style={[proportStyles.br8, styles.fieldCard]}
                className="flex-row items-center justify-between bg-[--background-color-bg-rh]"
            >
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text] font-[500]"
                    style={[proportStyles.fs14, { includeFontPadding: false }]}
                >
                    {activeOption?.label}
                </AppText>
                <Animated.View style={animatedStyle}>
                    <Icon size={scaleUp(18)} className="text-[--color-text]" icon="&#xe62a;" />
                </Animated.View>
            </Pressable>

            <BottomCard
                ref={sheetRef}
                handleChanges={syncArrow}
                handleAnimate={syncArrow}
                handleDismiss={syncArrow}
            >
                {title ? (
                    <AppText
                        className="text-[--color-text] font-[600]"
                        style={styles.sheetCenterTitle}
                        fontFamily="semibold"
                    >
                        {title}
                    </AppText>
                ) : null}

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
            </BottomCard>
        </>
    )
}

const styles = StyleSheet.create({
    fieldCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        minHeight: scaleUpVertical(30),
        borderRadius: scaleUp(8),
        paddingLeft: scaleUp(14),
        paddingRight: scaleUp(7),
        paddingVertical: scaleUpVertical(5),
    },
    fieldCardMainText: {
        fontSize: scaleUpFont(14),
        fontWeight: '500',
    },
    sheetCenterTitle: {
        fontSize: scaleUpFont(16),
        lineHeight: scaleUpFont(22),
        textAlign: 'center',
        marginBottom: scaleUpVertical(16),
    },
    sheetOptionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        // paddingHorizontal: scaleUp(16),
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
