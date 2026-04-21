import React from 'react'
import { StyleSheet } from 'react-native'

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
            <ActionsheetBackdrop style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }} />
            <ActionsheetContent className="bg-[--color-background-window] border-0">
                <ActionsheetDragIndicatorWrapper>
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

                {children}
            </ActionsheetContent>
        </Actionsheet>
    )
}

const styles = StyleSheet.create({
    dragIndicator: {
        width: scaleUp(40),
        marginBottom: scaleUp(12),
    },
    title: {
        fontSize: scaleUpFont(16),
        lineHeight: scaleUpFont(22),
        textAlign: 'center',
        marginBottom: scaleUp(16),
    },
})
