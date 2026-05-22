import React, { memo } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import AppText from '@/components/AppText'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const INDICATOR_WIDTH = proportionalScale(16)
const INDICATOR_HEIGHT = proportionalScale(2)
const TAB_GAP = proportionalScale(30)

const styles = StyleSheet.create({
    root: {
        width: '100%',
        overflow: 'visible',
    },
    scrollContent: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: proportionalScale(TAB_GAP),
        paddingHorizontal: proportionalScale(20),
        paddingTop: proportionalVerticalScale(4),
    },
    tab: {
        alignItems: 'center',
    },
    label: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
    },
    indicator: {
        width: INDICATOR_WIDTH,
        height: INDICATOR_HEIGHT,
        marginTop: proportionalVerticalScale(10),
        // marginBottom: -INDICATOR_HEIGHT / 2,
    },
})

const ContractPickerTopTabs = memo(function ContractPickerTopTabs({
    value,
    tabs,
    onChange,
    themeColors,
}) {
    return (
        <View style={styles.root} className="border-b border-[--color-border-line]">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} bounces={false}>
                <View style={styles.scrollContent}>
                    {tabs.map((tab) => {
                        const active = tab.key === value

                        return (
                            <Pressable
                                key={tab.key}
                                style={styles.tab}
                                onPress={() => onChange(tab.key)}
                            >
                                <AppText
                                    fontFamily="medium"
                                    style={styles.label}
                                    className={
                                        active
                                            ? 'text-[--color-text]'
                                            : 'text-[--color-text-subtle]'
                                    }
                                >
                                    {tab.label}
                                </AppText>
                                <View
                                    style={[
                                        styles.indicator,
                                        {
                                            backgroundColor: active
                                                ? themeColors.colorText
                                                : 'transparent',
                                        },
                                    ]}
                                />
                            </Pressable>
                        )
                    })}
                </View>
            </ScrollView>
        </View>
    )
})

export default ContractPickerTopTabs
