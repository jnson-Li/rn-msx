import React, { memo } from 'react'
import { Pressable, ScrollView, StyleSheet } from 'react-native'
import AlignAndroidText from '@/components/AlignAndroidText'
import { proportionalFontScale, proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'

const styles = StyleSheet.create({
    primaryContainer: {
        flexGrow: 0,
        flexShrink: 0,
        marginTop: proportionalVerticalScale(12),
    },
    secondaryContainer: {
        flexGrow: 0,
        flexShrink: 0,
        marginTop: proportionalVerticalScale(10),
    },
    primaryContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(18),
    },
    secondaryContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(8),
    },
    secondaryTab: {
        borderRadius: proportionalScale(999),
        paddingHorizontal: proportionalScale(10),
        paddingVertical: proportionalVerticalScale(6),
    },
})

const ContractPickerFilterTabs = memo(function ContractPickerFilterTabs({
    value,
    options,
    variant = 'primary',
    onChange,
}) {
    const isPrimary = variant === 'primary'

    return (
        <ScrollView
            horizontal
            bounces={false}
            showsHorizontalScrollIndicator={false}
            style={isPrimary ? styles.primaryContainer : styles.secondaryContainer}
            contentContainerStyle={isPrimary ? styles.primaryContent : styles.secondaryContent}
        >
            {options.map((item) => {
                const active = item.key === value

                return (
                    <Pressable
                        key={item.key}
                        onPress={() => onChange(item.key)}
                        style={isPrimary ? undefined : styles.secondaryTab}
                        className={
                            isPrimary
                                ? 'bg-transparent'
                                : active
                                  ? 'bg-[--color-border-line]'
                                  : 'bg-transparent'
                        }
                    >
                        <AlignAndroidText
                            fontWeight="medium"
                            style={{
                                fontSize: proportionalFontScale(isPrimary ? 14 : 12),
                                lineHeight: proportionalFontScale(isPrimary ? 20 : 18),
                            }}
                            className={
                                active
                                    ? 'text-[--color-text]'
                                    : 'text-[--color-text-subtle-weak]'
                            }
                        >
                            {item.label}
                        </AlignAndroidText>
                    </Pressable>
                )
            })}
        </ScrollView>
    )
})

export default ContractPickerFilterTabs

