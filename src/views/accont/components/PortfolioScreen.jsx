import React from 'react'
import { View, Text, FlatList, StyleSheet, Dimensions, TouchableOpacity } from 'react-native'
import { Share } from '@/assets/icon'

const screenHeight = Dimensions.get('window').height

const RWAStock = () => {
  return (
    <View className="flex-col mb-5">
      {/* 头部 */}
      <View className="flex-row border-b border-[--color-border-line] pb-2">
        {/* left */}
        <View className="flex-row items-center flex-1 gap-3">
          <View style={{ width: 30, height: 30, borderRadius: '50%', backgroundColor: 'red' }} ></View>
          <View className="flex-col gap-1">
            <Text className="text-[14px] font-[500] text-[--color-text]">QUBT.M</Text>
            <View className="flex-row gap-1">
              <Text className="text-[12px] font-[500] text-[--color-text-subtle]">买入/做多 </Text>
              <Text className="text-[12px] font-[500] text-[--color-text]">10X</Text>
            </View>
          </View>
        </View>
        {/* right */}
        <TouchableOpacity className="flex justify-end mt-1" hitSlop={10}>
          <Share size={20} />
        </TouchableOpacity>
      </View>
      <View className="flex-col gap-3 mt-2">
        <View className="flex-row justify-between">
          <View className="flex-col gap-1">
            <Text className="text-[12px] font-[400] text-[--color-text-subtle]">余额</Text>
            <Text className="text-[14px] font-[500] text-[--color-text]">00.999892</Text>
            <Text className="text-[12px] font-[500] text-[--color-text-subtle]">$13.59</Text>
          </View>
          <View className="flex-col items-end gap-1">
            <Text className="text-[12px] font-[400] text-[--color-text-subtle]">浮动盈亏</Text>
            <Text className="text-[14px] font-[500] text-[--color-text]">-00.999892</Text>
            <Text className="text-[12px] font-[500] text-[--color-text-subtle]">-17.28%</Text>
          </View>
        </View>
        <View className="flex-row justify-between">
          <View className="flex-col gap-1">
            <Text className="text-[12px] font-[400] text-[--color-text-subtle]">最新价格</Text>
            <Text className="text-[14px] font-[500] text-[--color-text]">$0.999</Text>
          </View>
          <View className="flex-col items-end gap-1">
            <Text className="text-[12px] font-[400] text-[--color-text-subtle]">成本价</Text>
            <Text className="text-[14px] font-[500] text-[--color-text]">$0.999</Text>
          </View>
        </View>
      </View>
    </View>
  )
}

const RWAContract = () => {
  return (
    <View className="flex-col mb-5">
      {/* 头部 */}
      <View className="flex-row border-b border-[--color-border-line] pb-2">
        {/* left */}
        <View className="flex-row items-center flex-1 gap-3">
          <View style={{ width: 30, height: 30, borderRadius: '50%', backgroundColor: 'red' }} ></View>
          <View className="flex-col gap-1">
            <Text className="text-[14px] font-[500] text-[--color-text]">QUBT.M</Text>
            <View className="flex-row gap-1">
              <Text className="text-[12px] font-[500] text-[--color-text-subtle]">买入/做多 </Text>
              <Text className="text-[12px] font-[500] text-[--color-text]">10X</Text>
            </View>
          </View>
        </View>
        {/* right */}
        <TouchableOpacity className="flex justify-end mt-1" hitSlop={10}>
          <Share size={20} />
        </TouchableOpacity>
      </View>
      <View className="flex-col gap-3 mt-2">
        <View className="flex-row justify-between">
          <View className="flex-col gap-1">
            <Text className="text-[12px] font-[400] text-[--color-text-subtle]">持仓数量</Text>
            <Text className="text-[14px] font-[500] text-[--color-text]">00.999892</Text>
            <Text className="text-[12px] font-[500] text-[--color-text-subtle]">$13.59</Text>
          </View>
          <View className="flex-col items-end gap-1">
            <Text className="text-[12px] font-[400] text-[--color-text-subtle]">实现盈亏</Text>
            <Text className="text-[14px] font-[500] text-[--color-text]">-00.999892</Text>
            <Text className="text-[12px] font-[500] text-[--color-text-subtle]">-17.28%</Text>
          </View>
        </View>
        <View className="flex-row justify-between">
          <View className="flex-col gap-1">
            <Text className="text-[12px] font-[400] text-[--color-text-subtle]">开仓价格</Text>
            <Text className="text-[14px] font-[500] text-[--color-text]">$0.999</Text>
          </View>
          <View className="flex-col gap-1">
            <Text className="text-[12px] font-[400] text-[--color-text-subtle]">开仓价格</Text>
            <Text className="text-[14px] font-[500] text-[--color-text]">$0.999</Text>
          </View>
          <View className="flex-col items-end gap-1">
            <Text className="text-[12px] font-[400] text-[--color-text-subtle]">开仓价格</Text>
            <Text className="text-[14px] font-[500] text-[--color-text]">$0.999</Text>
          </View>
        </View>
        <View className="flex-row justify-between">
          <View className="flex-col gap-1">
            <Text className="text-[12px] font-[400] text-[--color-text-subtle]">保证金</Text>
            <Text className="text-[14px] font-[500] text-[--color-text]">$0.999</Text>
          </View>
          <View className="flex-col gap-1">
            <Text className="text-[12px] font-[400] text-[--color-text-subtle]">止盈止损</Text>
            <Text className="text-[14px] font-[500] text-[--color-text]">$0.999</Text>
          </View>
          <View className="flex-col items-end gap-1">
            <Text className="text-[12px] font-[400] text-[--color-text-subtle]">平仓</Text>
            <Text className="text-[14px] font-[500] text-[--color-text]">$0.999</Text>
          </View>
        </View>
      </View>
    </View>
  )
}
export default function PortfolioScreen() {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const headersTitle = ['RWA现货', 'RWA合约']

  return (
    <View className="flex-1 gap-5">
      <View className="flex-row gap-5" >
        {headersTitle.map((item, index) => (
          <TouchableOpacity key={`header-${index}`} onPress={() => setActiveIndex(index)} className={`${activeIndex === index ? 'rounded-[6px] bg-[--color-background-primary100]' : ''} p-2`}>
            <Text className="text-[12px] font-[500] text-[--color-text] text-center">{item}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {activeIndex === 0 && <>
        <RWAStock />
        <RWAStock />
        <RWAStock />
        <RWAStock />
        <RWAStock />

      </>}
      {activeIndex === 1 && <RWAContract />}
    </View>
  )
}

