import { View } from 'react-native'
import { useSelector } from 'react-redux'
import SkeletonLoading from 'expo-skeleton-loading'

export default function CardRecordListItemSkeleton() {
    const theme = useSelector((state) => state.user.theme)
    const background = theme === 'light' ? '#d9d9d9' : '#555555'
    const highlight = theme === 'light' ? '#ffffff' : '#666666'

    return (
        <SkeletonLoading background={background} highlight={highlight}>
            <View className="w-full flex-row items-center justify-between py-[3px]">
                <View className="gap-[4px]">
                    <View className="h-[18px] w-[64px] rounded bg-[--color-background-primary100]" />
                    <View className="h-[12px] w-[108px] rounded bg-[--color-background-primary100]" />
                </View>
                <View className="items-end gap-[4px]">
                    <View className="h-[18px] w-[112px] rounded bg-[--color-background-primary100]" />
                    <View className="h-[12px] w-[56px] rounded bg-[--color-background-primary100]" />
                </View>
            </View>
        </SkeletonLoading>
    )
}
