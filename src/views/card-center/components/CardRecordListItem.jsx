import { View } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import dayjs from 'dayjs'
import { resolveCardTypeLabel } from '../utils/resolveCardTypeLabel'

export default function CardRecordListItem({ item }) {
    const { t } = useTranslation()
    const trialFundType = Number(item?.trialFundType)

    const applicableScenes =
        trialFundType === 1
            ? t('card_center_detail_applicable_scenes_1')
            : trialFundType === 2
              ? t('card_center_detail_applicable_scenes_2')
              : detail?.applicableScenarios || '--'

    return (
        <View className="w-full flex-row items-center justify-between">
            <View className="max-w-[50%] gap-[4px] py-[3px]">
                <AppText
                    className="text-[14px] leading-[18px] text-[--color-text]"
                    fontFamily="regular"
                    useFontForAllLanguages
                >
                    {resolveCardTypeLabel(item, t)}
                </AppText>
                <AppText
                    className="text-[12px] text-[--color-text-subtle]"
                    fontFamily="regular"
                    useFontForAllLanguages
                >
                    {dayjs(item?.acquiredAt).format('YYYY-MM-DD HH:mm') || '--'}
                </AppText>
            </View>
            <View className="max-w-[50%] items-end gap-[4px] py-[3px]">
                <AppText
                    className="text-[14px] leading-[18px] text-[--color-text]"
                    fontFamily="regular"
                    useFontForAllLanguages
                >
                    {item?.faceValue || '--'} {item?.rewardUnit || '--'}
                </AppText>
                <AppText
                    className="text-[12px] text-[--color-text-subtle]"
                    fontFamily="regular"
                    numberOfLines={2}
                >
                    {applicableScenes || '--'}
                </AppText>
            </View>
        </View>
    )
}
