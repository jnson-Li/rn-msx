import { useLayoutEffect } from 'react'
import { Pressable, ScrollView, Share, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useNavigation } from '@react-navigation/native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import AppText from '@/components/AppText'
import ShareIcon from '@/assets/icon/Share'

const GUIDE_TABS = [{ key: 'trial_fund', labelKey: 'card_center_guide_tab_trial_fund' }]

const TRIAL_FUND_RULE_KEYS = [
    'card_center_guide_trial_fund_rule_1',
    'card_center_guide_trial_fund_rule_2',
    'card_center_guide_trial_fund_rule_3',
    'card_center_guide_trial_fund_rule_4',
]

function GuideTabBar() {
    const { t } = useTranslation()

    return (
        <View className="w-full border-b border-[--color-border-line] bg-[--bg-color]">
            <View className="flex-row items-center gap-[24px]">
                {GUIDE_TABS.map((tab) => (
                    <View
                        key={tab.key}
                        className="items-center justify-center border-b-2 border-[--color-text] py-[14px]"
                    >
                        <AppText
                            className="text-[14px] leading-[14px] text-[--color-text]"
                            fontFamily="medium"
                        >
                            {t(tab.labelKey)}
                        </AppText>
                    </View>
                ))}
            </View>
        </View>
    )
}

export default function CardCenterGuide() {
    const { t } = useTranslation()
    const insets = useSafeAreaInsets()

    return (
        <ScrollView
            className="flex-1 bg-[--bg-color]"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
                paddingHorizontal: 16,
                paddingBottom: insets.bottom + 24,
            }}
        >
            <View className="gap-[20px]">
                <GuideTabBar />

                <View className="gap-[20px]">
                    {TRIAL_FUND_RULE_KEYS.map((ruleKey) => (
                        <AppText
                            key={ruleKey}
                            useFontForAllLanguages
                            className="text-[14px] leading-[20px] text-[--color-text-primary]"
                            fontFamily="regular"
                        >
                            {t(ruleKey)}
                        </AppText>
                    ))}
                </View>
            </View>
        </ScrollView>
    )
}
