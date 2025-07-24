import React from 'react'
import { View, Text, TouchableOpacity, ScrollView } from 'react-native'
import { useState, useRef, useEffect, useContext } from 'react'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import { useCountDown } from '@/hooks/useCountDown'

const CountDown = ({ times }) => {
    const { hours, minutes, seconds } = useCountDown(times * 1000 || 0)
    return (
        <View className="flex-row items-center gap-[4px] text-[14px] ">
            <View className="bg-[--color-text] rounded-[6px] w-[26px] h-[20px] items-center justify-center ">
                <Text className="text-[--bg-color] ">{hours || 0}</Text>
            </View>

            <Text className="text-[18px] font-[600] text-[--color-text] relative -top-[1px]">
                :
            </Text>
            <View className="bg-[--color-text] rounded-[6px] w-[26px] h-[20px] items-center justify-center ">
                <Text className=" text-[--bg-color]">{minutes || 0}</Text>
            </View>

            <Text className="text-[18px] font-[600]  text-[--color-text] relative -top-[1px]">
                :
            </Text>
            <View className="bg-[--color-text] rounded-[6px] w-[26px] h-[20px] items-center justify-center ">
                <Text className=" text-[--bg-color]">{seconds || 0}</Text>
            </View>
        </View>
    )
}

export default CountDown
