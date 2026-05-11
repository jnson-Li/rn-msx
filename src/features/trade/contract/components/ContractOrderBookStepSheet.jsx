import React, { forwardRef, useImperativeHandle, useRef } from 'react'
import { Pressable, View } from 'react-native'

import BottomCard from '@/components/BottomCard'
import AppText from '@/components/AppText'
import { proportStyles } from '@/styles/proportStyles'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'

const scaleUpFont = (size) => proportionalFontScale(size)
const scaleUp = (size) => proportionalScale(size)

function ContractOrderBookStepSheet({ steps, selectedStep, onSelect, onOpenChange }, ref) {
    const bottomSheetRef = useRef(null)

    useImperativeHandle(ref, () => ({
        open: () => bottomSheetRef.current?.open(),
        close: () => bottomSheetRef.current?.close(),
    }))

    const handlePress = (step) => {
        onSelect?.(step)
        bottomSheetRef.current?.close()
    }

    return (
        <BottomCard
            ref={bottomSheetRef}
            handleChanges={onOpenChange}
            handleAnimate={onOpenChange}
            handleDismiss={onOpenChange}
        >
            <View style={[proportStyles.pt4]}>
                {steps.map((step, index) => {
                    const active = selectedStep === step
                    return (
                        <Pressable
                            key={step}
                            onPress={() => handlePress(step)}
                            style={{
                                // paddingVertical: scaleUp(14),
                                paddingBottom:
                                    steps.length - 1 === index ? scaleUp(0) : scaleUp(32),
                            }}
                        >
                            <AppText
                                className={
                                    active ? 'text-[--color-text]' : 'text-[--color-text-subtle]'
                                }
                                fontFamily={active ? 'medium' : 'regular'}
                                useFontForAllLanguages
                                style={{ fontSize: scaleUpFont(16) }}
                            >
                                {step}
                            </AppText>
                        </Pressable>
                    )
                })}
            </View>
        </BottomCard>
    )
}

export default forwardRef(ContractOrderBookStepSheet)
