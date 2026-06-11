import { View } from 'react-native'
import { useSelector } from 'react-redux'
import SkeletonLoading from 'expo-skeleton-loading'

export default function CardCouponItemSkeleton() {
    const theme = useSelector((state) => state.user.theme)
    const background = theme === 'light' ? '#d9d9d9' : '#555555'
    const highlight = theme === 'light' ? '#ffffff' : '#666666'

    return (
        <SkeletonLoading background={background} highlight={highlight}>
            <View className="mb-[12px] h-[104px] flex-row overflow-hidden rounded-[12px]">
                <View className="h-[104px] flex-1 justify-between px-[14px] py-[12px]">
                    <View className="gap-[4px]">
                        <View className="h-[20px] w-[75%] rounded bg-[--color-background-primary100]" />
                        <View className="h-[18px] w-[52px] rounded bg-[--color-background-primary100]" />
                    </View>
                    <View className="h-[16px] w-[60%] rounded bg-[--color-background-primary100]" />
                </View>
                <View className="h-[104px] w-[136px] items-center justify-center px-[18px] py-[12px]">
                    <View className="h-full w-[90px] items-center justify-between">
                        <View className="items-center gap-[4px]">
                            <View className="h-[20px] w-[64px] rounded bg-[--color-background-primary100]" />
                            <View className="h-[12px] w-[48px] rounded bg-[--color-background-primary100]" />
                        </View>
                        <View className="h-[32px] w-[90px] rounded-full bg-[--color-background-primary100]" />
                    </View>
                </View>
            </View>
        </SkeletonLoading>
    )
}
