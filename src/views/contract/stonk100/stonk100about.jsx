import React from 'react'
import { View, Text } from 'react-native'
import Button from '@/views/contract/components/button'
export default function Stonk100About({ handleTradePress }) {
    return (
        <View className="flex flex-col justify-between flex-1">
            <View className="px-4 ">
                <Text className="text-[--color-text-weak] text-[16px] font-[400] leading-[26px]">
                    ​苹果公司（Apple
                    Inc.）是全球最大的企业之一，拥有面向消费者和企业的广泛硬件与软件产品组合。其中，iPhone
                    占据公司大部分销售额，而苹果的其他产品，如 Mac、iPad 和 Watch，则以 iPhone
                    为核心，构建起庞大的软件生态系统。苹果公司不断拓展应用领域，例如流媒体视频、订阅捆绑服务以及增强现实。公司自行设计软件和半导体，同时与富士康、台积电等代工厂商合作生产产品和芯片。略少于一半的苹果销售额直接来自其旗舰店，其余大部分则通过合作伙伴和分销渠道间接获得。
                </Text>
            </View>

            <View className="pt-4 border-t border-[--color-border-line] px-4">
                <Button
                    title="交易"
                    type="black"
                    isRounded
                    fontColor="--color-text-high"
                    onPress={() => {
                        handleTradePress()
                    }}
                ></Button>
            </View>
        </View>
    )
}
