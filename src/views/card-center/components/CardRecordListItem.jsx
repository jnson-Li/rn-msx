import { View } from 'react-native'
import AppText from '@/components/AppText'
import dayjs from 'dayjs'

export default function CardRecordListItem({ item }) {
    return (
        <View className="w-full flex-row items-center justify-between">
            <View className="max-w-[50%] gap-[4px] py-[3px]">
                <AppText
                    className="text-[14px] leading-[18px] text-[--color-text]"
                    fontFamily="regular"
                    useFontForAllLanguages
                >
                    {item.cardType === 3
                        ? '合约体验金'
                        : item.cardType === 1
                          ? '现货手续费券'
                          : item.cardType === 2
                            ? '合约手续费券'
                            : '--'}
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
                    {item?.sourceName || '--'}
                </AppText>
            </View>
        </View>
    )
}
