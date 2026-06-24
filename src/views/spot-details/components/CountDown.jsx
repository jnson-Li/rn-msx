import React from 'react'
import { View } from 'react-native'
import { useCountDown } from '@/hooks/useCountDown'
import AppText from '@/components/AppText'

const CountDown = ({ times }) => {
    const { days, hours, minutes, seconds } = useCountDown(times * 1000 || 0)
    const displayHours = String(Number(days || 0) * 24 + Number(hours || 0)).padStart(2, '0')
    return (
        <View className="flex-row items-center gap-[4px] text-[14px] ">
            <View className="bg-[--color-text] rounded-[6px] w-[26px] h-[20px] items-center justify-center ">
                <AppText className="text-[--bg-color] " fontFamily="regular" useFontForAllLanguages>
                    {displayHours}
                </AppText>
            </View>

            <AppText
                className="text-[18px] font-[600] text-[--color-text] relative -top-[1px]"
                fontFamily="semibold"
            >
                :
            </AppText>
            <View className="bg-[--color-text] rounded-[6px] w-[26px] h-[20px] items-center justify-center ">
                <AppText className=" text-[--bg-color]" fontFamily="regular" useFontForAllLanguages>
                    {minutes || 0}
                </AppText>
            </View>

            <AppText
                className="text-[18px] font-[600]  text-[--color-text] relative -top-[1px]"
                fontFamily="semibold"
                useFontForAllLanguages
            >
                :
            </AppText>
            <View className="bg-[--color-text] rounded-[6px] w-[26px] h-[20px] items-center justify-center ">
                <AppText className=" text-[--bg-color]" fontFamily="regular" useFontForAllLanguages>
                    {seconds || 0}
                </AppText>
            </View>
        </View>
    )
}

export default CountDown
