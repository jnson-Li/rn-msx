import React, { memo, useMemo } from 'react'
import { Pressable, ScrollView, StyleSheet } from 'react-native'
import AppText from '@/components/AppText'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const PILL_ROW_HEIGHT = proportionalVerticalScale(30)

const styles = StyleSheet.create({
    container: {
        flexGrow: 0,
        flexShrink: 0,
    },
    primaryContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(28),
    },
    pillContent: {
        flexDirection: 'row',
        alignItems: 'stretch',
        gap: proportionalScale(8),
        height: PILL_ROW_HEIGHT,
    },
    pillTab: {
        alignSelf: 'stretch',
        justifyContent: 'center',
        borderRadius: proportionalScale(999),
        paddingHorizontal: proportionalScale(10),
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
        if (isPrimary && !activePillBackground) return styles.primaryContent
        return styles.pillContent
    }, [activePillBackground, isPrimary])

    return (
        <ScrollView
            horizontal
            bounces={false}
            showsHorizontalScrollIndicator={false}
            style={[
                styles.container,
                {
                    marginTop: proportionalVerticalScale(isPrimary ? 12 : 10),
                },
                usePillActiveBackground && { height: PILL_ROW_HEIGHT },
            ]}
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
                        <AppText
                            fontWeight="medium"
                            style={{
                                fontSize: proportionalFontScale(isPrimary ? 14 : 12),
                                lineHeight: proportionalFontScale(isPrimary ? 20 : 18),
                                fontWeight: '500',
                            }}
                            className={
                                active ? 'text-[--color-text]' : 'text-[--color-text-subtle-weak]'
                            }
                        >
                            {item.label}
                        </AppText>
                    </Pressable>
                )
            })}
        </ScrollView>
    )
})

export default ContractPickerFilterTabs
