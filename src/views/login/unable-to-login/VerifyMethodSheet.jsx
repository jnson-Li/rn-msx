import React from 'react'
import { View, Pressable, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import Icon from '@/components/Icon'
import {
    Actionsheet,
    ActionsheetContent,
    ActionsheetDragIndicator,
    ActionsheetDragIndicatorWrapper,
    ActionsheetBackdrop,
} from '@/components/ui/actionsheet'
import { VERIFY_METHOD_OPTIONS } from './constants'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const styles = StyleSheet.create({
    title: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(22),
        marginBottom: proportionalVerticalScale(16),
        textAlign: 'center',
    },
    optionRow: {
        borderRadius: proportionalScale(12),
        paddingHorizontal: proportionalScale(16),
        paddingVertical: proportionalVerticalScale(18),
        marginBottom: proportionalVerticalScale(12),
        minHeight: proportionalVerticalScale(64),
    },
    optionText: {
        fontSize: proportionalFontScale(15),
        lineHeight: proportionalVerticalScale(20),
        flex: 1,
        paddingRight: proportionalScale(12),
    },
})

const VerifyMethodSheet = ({ isOpen, selectedMethod, onClose, onSelect }) => {
    const { t } = useTranslation()

    return (
        <Actionsheet isOpen={isOpen} onClose={onClose}>
            <ActionsheetBackdrop className="bg-[#000000]" />
            <ActionsheetContent className="bg-[--color-background-window] border-0 px-5 pb-8">
                <ActionsheetDragIndicatorWrapper>
                    <ActionsheetDragIndicator className="bg-[--color-text-disabled]" />
                </ActionsheetDragIndicatorWrapper>
                <AppText className="text-[--color-text]" style={styles.title} fontFamily="medium">
                    {t('unable_login_select_verify_method')}
                </AppText>
                {VERIFY_METHOD_OPTIONS.map((option) => {
                    const selected = option.id === selectedMethod
                    return (
                        <Pressable
                            key={option.id}
                            onPress={() => {
                                onSelect(option.id)
                                onClose()
                            }}
                            className="flex-row items-center justify-between border border-[--color-border-line] bg-[--color-background-primary50]"
                            style={styles.optionRow}
                        >
                            <AppText
                                className="text-[--color-text]"
                                style={styles.optionText}
                                fontFamily="medium"
                            >
                                {t(option.titleKey)}
                            </AppText>
                            {selected ? (
                                <Icon
                                    size={proportionalScale(20)}
                                    className="text-[--color-text]"
                                    icon="&#xe66e;"
                                />
                            ) : (
                                <View style={{ width: proportionalScale(20) }} />
                            )}
                        </Pressable>
                    )
                })}
            </ActionsheetContent>
        </Actionsheet>
    )
}

export default VerifyMethodSheet
