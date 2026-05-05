import React from 'react'
import { StyleSheet, View } from 'react-native'

import AppText from '@/components/AppText'
import {
    Actionsheet,
    ActionsheetBackdrop,
    ActionsheetContent,
    ActionsheetDragIndicator,
    ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet'

import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

export default function AppActionSheet({ isOpen, title, snapPoints, children, onClose }) {
    return (
        <Actionsheet
            isOpen={isOpen}
            onClose={onClose}
            {...(snapPoints != null ? { snapPoints } : {})}
        >
            <ActionsheetBackdrop
                style={{
                    backgroundColor: 'rgba(0, 0, 0, 0.6)',
                }}
            />
            <ActionsheetContent
                style={{
                    borderTopLeftRadius: scaleUp(20),
                    borderTopRightRadius: scaleUp(20),
                    paddingHorizontal: scaleUp(20),
                    paddingBottom: scaleUp(20),
                    paddingTop: scaleUp(0),
                }}
                className="bg-[--color-background-window] border-0"
            >
                <ActionsheetDragIndicatorWrapper
                    className="flex justify-center items-center"
                    style={{ height: scaleUp(35) }}
                >
                    <ActionsheetDragIndicator
                        className="bg-[--color-text]"
                        style={styles.dragIndicator}
                    />
                </ActionsheetDragIndicatorWrapper>

                {title ? (
                    <AppText
                        className="text-[--color-text] font-[600]"
                        style={styles.title}
                        fontFamily="semibold"
                    >
                        {title}
                    </AppText>
                ) : null}

                <View style={{}}>{children}</View>
            </ActionsheetContent>
        </Actionsheet>
    )
}

const styles = StyleSheet.create({
    dragIndicator: {
        width: scaleUp(30),
        height: scaleUp(3),
        borderRadius: scaleUp(30),
    },
    title: {
        fontSize: scaleUpFont(16),
        lineHeight: scaleUpFont(22),
        textAlign: 'center',
        marginBottom: scaleUp(16),
    },
})
