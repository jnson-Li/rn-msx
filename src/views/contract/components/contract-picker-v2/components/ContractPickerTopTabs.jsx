import React, { memo } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import AlignAndroidText from '@/components/AlignAndroidText'
import { proportionalFontScale, proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(20),
    },
    tab: {
        paddingVertical: proportionalVerticalScale(4),
    },
    label: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
    },
    underline: {
        marginTop: proportionalVerticalScale(6),
        height: 2,
        borderRadius: 999,
    },
})

const ContractPickerTopTabs = memo(function ContractPickerTopTabs({
    value,
    tabs,
    onChange,
    themeColors,
}) {
    return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} bounces={false}>
            <View style={styles.container}>
                {tabs.map((tab) => {
                    const active = tab.key === value

                    return (
                        <Pressable key={tab.key} style={styles.tab} onPress={() => onChange(tab.key)}>
                            <AlignAndroidText
                                fontWeight="medium"
                                style={styles.label}
                                className={active ? 'text-[--color-text]' : 'text-[--color-text-subtle]'}
                            >
                                {tab.label}
                            </AlignAndroidText>
                            <View
                                style={[
                                    styles.underline,
                                    {
                                        width: active ? proportionalScale(22) : 0,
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
    )
})

export default ContractPickerTopTabs

