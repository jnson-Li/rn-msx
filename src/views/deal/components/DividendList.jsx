import React, { useState } from 'react'
import { View, Text, FlatList, ScrollView, TouchableOpacity } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

const months = [
    '1月',
    '2月',
    '3月',
    '4月',
    '5月',
    '6月',
    '7月',
    '8月',
    '9月',
    '10月',
    '11月',
    '12月',
]

// 模拟分红数据（所有月份相同）
const sharedDividends = [
    {
        id: '1',
        symbol: 'AAPLE.DUSD',
        code: 'AAPL.d',
        dividend: '$217.82/—',
        position: '$29.22',
        expected: '+$3618.98',
        recordDate: '2025/03/39 14:58:56',
        executeDate: '2025/03/39 14:58:56',
    },
    {
        id: '2',
        symbol: 'AAPLE.DUSD',
        code: 'AAPL.d',
        dividend: '—/30%',
        position: '$29.22',
        expected: '+$3618.98',
        recordDate: '2025/03/39 14:58:56',
        executeDate: '2025/03/39 14:58:56',
    },
    {
        id: '3',
        symbol: 'AAPLE.DUSD',
        code: 'AAPL.d',
        dividend: '—/30%',
        position: '$29.22',
        expected: '+$3618.98',
        recordDate: '2025/03/39 14:58:56',
        executeDate: '2025/03/39 14:58:56',
    },
    {
        id: '4',
        symbol: 'AAPLE.DUSD',
        code: 'AAPL.d',
        dividend: '—/30%',
        position: '$29.22',
        expected: '+$3618.98',
        recordDate: '2025/03/39 14:58:56',
        executeDate: '2025/03/39 14:58:56',
    },
]

const mockDividendData = Object.fromEntries(
    Array.from({ length: 12 }, (_, i) => [i + 1, sharedDividends]),
)

const DividendList = () => {
    const [selectedMonth, setSelectedMonth] = useState(6)

    const renderMonthItem = ({ item, index }) => (
        <TouchableOpacity
            onPress={() => setSelectedMonth(index + 1)}
            style={{ marginRight: index === months.length - 1 ? 0 : 15 }}
            className={`px-5 py-2 rounded-xl mx-1 ${
                selectedMonth === index + 1 ? 'bg-[--color-background-primary50]' : ''
            }`}
        >
            <Text
                className={`text-[--color-text] text-[16px] ${
                    selectedMonth === index + 1 ? 'text-[--color-text] font-bold' : ''
                }`}
            >
                {item}
            </Text>
        </TouchableOpacity>
    )

    const renderDividendItem = ({ item }) => (
        
        <View className="rounded-xl p-4 mb-3 shadow-sm">
            {/* 股票名称 */}
            <View className="flex-row items-center mb-2">
                <View className="w-[27px] h-[27px] rounded-full  items-center justify-center bg-[--color-background-w]">
                <Ionicons name="logo-apple" size={20} color="white" />
                </View>
                <Text className="ml-2 font-bold text-[--color-text] text-[16px]">
                    {item.symbol}
                </Text>
            </View>

            <View className="flex-row justify-between">
                <View className="flex-1">
                    <Text className="text-[--color-text-subtle] text-[12px] mt-1">代码</Text>
                    <Text className="text-[--color-text] text-[14px] mt-1">{item.code}</Text>

                    <Text className="text-[--color-text-subtle] text-[12px] mt-2">我的仓位</Text>
                    <Text className="text-[--color-text] text-[14px] mt-1">{item.position}</Text>

                    <Text className="text-[--color-text-subtle] text-[12px] mt-2">登记日</Text>
                    <Text className="text-[--color-text] text-[12px] mt-1">{item.recordDate}</Text>
                </View>

                <View className="flex-1 items-end">
                    <Text className="text-[--color-text-subtle] text-[12px] mt-1">每股派息/分割比例</Text>
                    <Text className="text-green-600 font-bold text-[14px] mt-1">{item.dividend}</Text>

                    <Text className="text-[--color-text-subtle] text-[12px] mt-2">预计收益</Text>
                    <Text className="text-green-600 font-bold text-[14px] mt-1">{item.expected}</Text>

                    <Text className="text-[--color-text-subtle] text-[12px] mt-2">执行日</Text>
                    <Text className="text-[--color-text] text-[12px] mt-1">{item.executeDate}</Text>
                </View>
            </View>
        </View>
    )

    return (
        <ScrollView className="bg-[--bg-color]">
            {/* 月份选择卡片区域 */}
            <View className="border-[--color-border-line] border rounded-xl ">
                <FlatList
                    data={months}
                    renderItem={renderMonthItem}
                    keyExtractor={(_, index) => index.toString()}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 8 }}
                />
            </View>

            {/* 分红记录 */}
            <View className="border border-[--color-border-line] rounded-xl mt-3">
                <FlatList
                    data={mockDividendData[selectedMonth]}
                    renderItem={renderDividendItem}
                    keyExtractor={(item) => item.id}
                    scrollEnabled={false}
                />
            </View>
        </ScrollView>
    )
}

export default DividendList
