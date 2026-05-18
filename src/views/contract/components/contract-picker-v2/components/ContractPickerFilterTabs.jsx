import React, { memo, useMemo } from 'react'
import { Pressable, ScrollView, StyleSheet } from 'react-native'
import AlignAndroidText from '@/components/AlignAndroidText'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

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
        gap: proportionalScale(28),
    },
    /** 自选二级 Tab：间距与三级 Tab 一致 */
    favoritesPrimaryContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(8),
    },
    secondaryContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(8),
    },
    pillTab: {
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
    /** 仅自选二级 Tab：选中背景与现货/合约三级 Tab 一致 */
    activePillBackground = false,
}) {
    const isPrimary = variant === 'primary'
    const usePillActiveBackground = !isPrimary || activePillBackground

    const contentContainerStyle = useMemo(() => {
        if (!isPrimary) return styles.secondaryContent
        if (activePillBackground) return styles.favoritesPrimaryContent
        return styles.primaryContent
    }, [activePillBackground, isPrimary])

    return (
        <ScrollView
            horizontal
            bounces={false}
            showsHorizontalScrollIndicator={false}
            style={isPrimary ? styles.primaryContainer : styles.secondaryContainer}
            contentContainerStyle={contentContainerStyle}
        >
            {options.map((item) => {
                const active = item.key === value

                return (
                    <Pressable
                        key={item.key}
                        onPress={() => onChange(item.key)}
                        style={usePillActiveBackground ? styles.pillTab : undefined}
                        className={
                            usePillActiveBackground && active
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
                                active ? 'text-[--color-text]' : 'text-[--color-text-subtle-weak]'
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
