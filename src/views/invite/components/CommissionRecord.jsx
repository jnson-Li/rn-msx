import React, { useState } from 'react'
import { View, Pressable, StyleSheet } from 'react-native'
import { useSelector } from 'react-redux'
import AppText from '@/components/AppText'
import CommissionFeeTab from './CommissionFeeTab'
import InviteeDetailTab from './InviteeDetailTab'
import { jsTheme } from '@/theme/jstheme'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const ps = (n) => proportionalScale(n)
const pv = (n) => proportionalVerticalScale(n)
const pf = (n) => proportionalFontScale(n)

// TODO: 接口就绪后从 API 获取用户类型
const MOCK_IS_AGENT = true

const TABS = [
    { key: 'commission', label: '手续费返佣' },
    { key: 'invitees', label: '邀请用户明细' },
]

const CommissionRecord = ({ onBack }) => {
    const theme = useSelector((state) => state.user.theme)
    const palette = jsTheme[theme]

    const [activeTab, setActiveTab] = useState('commission')

    // TODO: 接口就绪后替换 MOCK_IS_AGENT
    const isAgentUser = MOCK_IS_AGENT

    return (
        <View style={styles.container} className="bg-[--bg-color]">
            {/* Tab 栏 */}
            <View style={styles.tabBarWrapper} className="border-b border-[--color-border-header]">
                <View style={styles.tabBar}>
                    {TABS.map((tab) => {
                        const isActive = activeTab === tab.key
                        return (
                            <Pressable
                                key={tab.key}
                                style={styles.tabItem}
                                onPress={() => setActiveTab(tab.key)}
                            >
                                <AppText
                                    fontFamily={isActive ? 'semibold' : 'medium'}
                                    className={
                                        isActive
                                            ? 'text-[--color-text]'
                                            : 'text-[--color-text-subtle]'
                                    }
                                    style={styles.tabText}
                                    useFontForAllLanguages
                                >
                                    {tab.label}
                                </AppText>
                                {isActive && (
                                    <View
                                        style={[
                                            styles.tabIndicator,
                                            { backgroundColor: palette.colorText },
                                        ]}
                                    />
                                )}
                            </Pressable>
                        )
                    })}
                </View>
            </View>

            {/* Tab 内容区 */}
            {activeTab === 'commission' && <CommissionFeeTab isAgentUser={isAgentUser} />}
            {activeTab === 'invitees' && <InviteeDetailTab isAgentUser={isAgentUser} />}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    // Tab 栏
    tabBarWrapper: {
        paddingHorizontal: ps(20),
    },
    tabBar: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: ps(20),
    },
    tabItem: {
        height: pv(44),
        justifyContent: 'center',
        alignItems: 'center',
    },
    tabText: {
        fontSize: pf(14),
    },
    tabIndicator: {
        position: 'absolute',
        bottom: 0,
        width: ps(16),
        height: pv(2),
        borderRadius: ps(1),
    },
})

export default CommissionRecord
