import React, { useLayoutEffect, useRef } from 'react'
import { View, ScrollView, Pressable } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSelector } from 'react-redux'
import { Image } from 'expo-image'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import InviteShareModal from './components/InviteShareModal'
import { jsTheme } from '@/theme/jstheme'
import inviteGiftLight from '@/assets/images/invite/inviteGift_light.png'
import inviteGiftDark from '@/assets/images/invite/inviteGift_dark.png'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'
import CardRecordIcon from '@/assets/icon/card/CardRecordIcon'
import CopyIcon from '@/assets/icon/CopyIcon'
import ServiceIcon from '@/assets/icon/ServiceIcon'
import { showCustomerService } from '@/utils/intercom'

const ps = (n) => proportionalScale(n)
const pv = (n) => proportionalVerticalScale(n)
const pf = (n) => proportionalFontScale(n)

// TODO: 接口就绪后从 API 获取用户类型与返佣数据
const MOCK_IS_AGENT = false

const MOCK_NORMAL_DATA = {
    rebateRate: '18%',
    totalRebate: '293,485.34',
    yesterdayRebate: '85.34',
    directInviteCount: '24',
    inviteLink: 'http://www/MSX...5679',
    inviteCode: '495NG75',
}

const MOCK_AGENT_DATA = {
    spotRate: '15%',
    contractRate: '8%',
    yesterdayRebateTotal: '293,485.34',
    yesterdayRebateSelf: '85.34',
    directInviteCount: '23',
    teamCount: '367',
    inviteLink: 'http://www/MSX...5679',
    inviteCode: '495NG75',
}

const StatCard = ({ value, label }) => (
    <View
        className="flex-1 bg-[--color-background-window] items-center justify-center"
        style={{ borderRadius: ps(12), padding: ps(14), height: pv(78) }}
    >
        <AppText
            className="font-bold text-[--color-text]"
            style={{ fontSize: pf(18) }}
            fontFamily="bold"
        >
            {value}
        </AppText>
        <AppText
            className="text-[--color-text-subtle]"
            style={{ fontSize: pf(12), marginTop: pv(6) }}
            fontFamily="regular"
            useFontForAllLanguages
        >
            {label}
        </AppText>
    </View>
)

const RateItem = ({ rate, label }) => (
    <View className="flex-col" style={{ gap: pv(2) }}>
        <AppText
            className="font-bold text-[--color-text-green-deep]"
            style={{ fontSize: pf(36), lineHeight: pv(40) }}
            fontFamily="bold"
        >
            {rate}
        </AppText>
        <AppText
            className="text-[--color-text-subtle]"
            style={{ fontSize: pf(12) }}
            fontFamily="regular"
            useFontForAllLanguages
        >
            {label}
        </AppText>
    </View>
)

const InviteInfoCard = ({ inviteLink, inviteCode }) => (
    <View
        className="bg-[--color-background-window]"
        style={{ borderRadius: ps(12), padding: ps(14), gap: pv(20) }}
    >
        <View className="flex-row justify-between items-center">
            <AppText
                className="text-[--color-text-subtle]"
                style={{ fontSize: pf(12) }}
                fontFamily="regular"
                useFontForAllLanguages
            >
                邀请链接
            </AppText>
            <View className="flex-row items-center" style={{ gap: ps(2) }}>
                <AppText
                    className="text-[--color-text]"
                    style={{ fontSize: pf(12) }}
                    fontFamily="regular"
                >
                    {inviteLink}
                </AppText>
                <CopyIcon size={16} />
            </View>
        </View>

        <View className="flex-row justify-between items-center">
            <AppText
                className="text-[--color-text-subtle]"
                style={{ fontSize: pf(12) }}
                fontFamily="regular"
                useFontForAllLanguages
            >
                邀请码
            </AppText>
            <View className="flex-row items-center" style={{ gap: ps(2) }}>
                <AppText
                    className="text-[--color-text]"
                    style={{ fontSize: pf(12) }}
                    fontFamily="regular"
                >
                    {inviteCode}
                </AppText>
                <CopyIcon size={16} />
            </View>
        </View>
    </View>
)

const Invite = () => {
    const navigation = useNavigation()
    const insets = useSafeAreaInsets()
    const inviteShareModalRef = useRef(null)
    const theme = useSelector((state) => state.user.theme)
    const palette = jsTheme[theme]

    // TODO: 接口就绪后替换 MOCK_IS_AGENT
    const isAgentUser = MOCK_IS_AGENT
    const inviteData = isAgentUser ? MOCK_AGENT_DATA : MOCK_NORMAL_DATA

    useLayoutEffect(() => {
        navigation.setOptions({
            headerRight: () => (
                <Pressable onPress={() => navigation.navigate('CommissionRecord')}>
                    <CardRecordIcon size={20} />
                </Pressable>
            ),
        })
    }, [navigation])

    return (
        <View className="flex-1 bg-[--bg-color]" style={{ marginTop: pv(17) }}>
            <ScrollView className="flex-1" bounces={false} showsVerticalScrollIndicator={false}>
                {/* 头部内容区 */}
                <View
                    className="flex-row justify-between items-center"
                    style={{ paddingHorizontal: ps(20) }}
                >
                    <View className="flex-col" style={{ gap: pv(14), width: ps(179) }}>
                        <View className="flex-col" style={{ gap: pv(8) }}>
                            <AppText
                                className="font-semibold text-[--color-text]"
                                style={{ fontSize: pf(28), lineHeight: pv(30) }}
                                fontFamily="semibold"
                                useFontForAllLanguages
                            >
                                邀请好友
                            </AppText>
                            <AppText
                                className="font-semibold text-[--color-text]"
                                style={{ fontSize: pf(28), lineHeight: pv(30) }}
                                fontFamily="semibold"
                                useFontForAllLanguages
                            >
                                一起
                                <AppText
                                    className={`font-semibold ${isAgentUser ? 'text-[--color-bg-green-rh]' : 'text-[--color-text-green-deep]'}`}
                                    style={{ fontSize: pf(28), lineHeight: pv(30) }}
                                    fontFamily="semibold"
                                >
                                    赚币
                                </AppText>
                            </AppText>
                        </View>
                        <AppText
                            className="text-[--color-text-subtle]"
                            style={{ fontSize: pf(14) }}
                            fontFamily="regular"
                            useFontForAllLanguages
                        >
                            在MSX交易所中现货、合约交易中赚取达
                            <AppText
                                className="font-semibold text-[--color-text]"
                                style={{ fontSize: pf(16) }}
                                fontFamily="semibold"
                            >
                                {' '}
                                20%{' '}
                            </AppText>
                            的佣金
                        </AppText>
                    </View>

                    <Image
                        source={theme === 'light' ? inviteGiftLight : inviteGiftDark}
                        style={{ width: ps(170), height: pv(128) }}
                        contentFit="contain"
                    />
                </View>

                {/* 返佣数据区 */}
                <View
                    className="flex-col"
                    style={{ gap: pv(16), paddingHorizontal: ps(20), marginTop: pv(30) }}
                >
                    {isAgentUser ? (
                        <>
                            <View className="flex-row items-center" style={{ gap: ps(38) }}>
                                <RateItem rate={inviteData.spotRate} label="您的现货返佣比例" />
                                <RateItem rate={inviteData.contractRate} label="您的合约返佣比例" />
                            </View>

                            <View className="flex-col" style={{ gap: ps(10) }}>
                                <View className="flex-row" style={{ gap: ps(10) }}>
                                    <StatCard
                                        value={inviteData.yesterdayRebateTotal}
                                        label="昨日返佣(USDT)"
                                    />
                                    <StatCard
                                        value={inviteData.yesterdayRebateSelf}
                                        label="昨日返佣(USDT)"
                                    />
                                </View>
                                <View className="flex-row" style={{ gap: ps(10) }}>
                                    <StatCard
                                        value={inviteData.directInviteCount}
                                        label="直邀人数"
                                    />
                                    <StatCard value={inviteData.teamCount} label="团队人数" />
                                </View>
                            </View>
                        </>
                    ) : (
                        <>
                            <RateItem rate={inviteData.rebateRate} label="您的返佣比例" />

                            <View
                                className="bg-[--color-background-window] items-center justify-center"
                                style={{ borderRadius: ps(12), padding: ps(14), height: pv(78) }}
                            >
                                <AppText
                                    className="font-bold text-[--color-text]"
                                    style={{ fontSize: pf(18) }}
                                    fontFamily="bold"
                                >
                                    {inviteData.totalRebate}
                                </AppText>
                                <AppText
                                    className="text-[--color-text-subtle]"
                                    style={{ fontSize: pf(12), marginTop: pv(6) }}
                                    fontFamily="regular"
                                    useFontForAllLanguages
                                >
                                    总返佣 (USDT)
                                </AppText>
                            </View>

                            <View className="flex-row" style={{ gap: ps(10) }}>
                                <StatCard
                                    value={inviteData.yesterdayRebate}
                                    label="总返佣 (USDT)"
                                />
                                <StatCard value={inviteData.directInviteCount} label="直邀人数" />
                            </View>
                        </>
                    )}

                    <InviteInfoCard
                        inviteLink={inviteData.inviteLink}
                        inviteCode={inviteData.inviteCode}
                    />
                </View>

                {/* 咨询客服 */}
                <Pressable
                    className="flex-row justify-center items-center"
                    onPress={() => {
                        showCustomerService && showCustomerService()
                    }}
                    style={{
                        gap: ps(4),
                        paddingVertical: pv(12),
                        marginTop: pv(96),
                    }}
                >
                    <ServiceIcon size={14} fill={palette.colorTextSubtleWeak} />
                    <AppText
                        className="text-[--color-text-subtle-weak]"
                        style={{ fontSize: pf(12) }}
                        fontFamily="regular"
                        useFontForAllLanguages
                    >
                        咨询客服
                    </AppText>
                </Pressable>
            </ScrollView>

            <InviteShareModal ref={inviteShareModalRef} />

            {/* 底部操作栏 */}
            <View
                className="flex-row items-center"
                style={{
                    gap: ps(12),
                    paddingHorizontal: ps(20),
                    paddingBottom: Math.max(insets.bottom, pv(32)),
                }}
            >
                {isAgentUser ? (
                    <AppButton
                        type="hollowout"
                        className="flex-1 rounded-full border border-[--color-border-header3]"
                        style={{ height: pv(44) }}
                    >
                        <View className="items-center justify-center">
                            <AppText
                                className="font-medium text-[--color-text] text-center"
                                style={{ fontSize: pf(16) }}
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                详细数据
                            </AppText>
                            <AppText
                                className="font-medium text-[--color-text-subtle] text-center"
                                style={{ fontSize: pf(10) }}
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                前往后台代理
                            </AppText>
                        </View>
                    </AppButton>
                ) : (
                    <AppButton
                        type="hollowout"
                        className="flex-1 rounded-full border border-[--color-border-header3]"
                        style={{ height: pv(44) }}
                        onPress={() => navigation.navigate('AgentApply')}
                    >
                        <View className="items-center justify-center">
                            <AppText
                                className="font-medium text-[--color-text] text-center"
                                style={{ fontSize: pf(16) }}
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                加入代理计划
                            </AppText>
                            <AppText
                                className="font-medium text-[--color-text-subtle] text-center"
                                style={{ fontSize: pf(10) }}
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                更高返佣比例
                            </AppText>
                        </View>
                    </AppButton>
                )}

                <AppButton
                    type="green"
                    className="flex-1 rounded-full"
                    textClassName="text-center"
                    textStyle={{ fontSize: pf(16), lineHeight: pv(22) }}
                    onPress={() =>
                        inviteShareModalRef.current?.open({ inviteCode: inviteData.inviteCode })
                    }
                >
                    邀请好友
                </AppButton>
            </View>
        </View>
    )
}

export default Invite
