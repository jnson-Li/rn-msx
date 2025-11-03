import React, { useLayoutEffect, } from 'react'
import { View, Text, TouchableOpacity, Image } from 'react-native'
import { BackIcon } from '@/assets/icon'
import { I } from '@expo/html-elements';
export default function SelectAssetScreen({ route, navigation }) {
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={() => {
          // navigation.navigate('SendPage') 
          console.log('点击');

        }}
          style={{
            paddingTop: 5,
            paddingLeft: 8,
            justifyContent: 'center',
            alignItems: 'center',
            // backgroundColor: 'red'
          }}
        >
          <BackIcon />
        </TouchableOpacity>
      )
    });
  }, [navigation])

  const options = [
    {
      name: 'USDT',
      subtitle: 'Tether',
      logo: require('@/assets/images/chain-logo/USDT.png'),
    },
    {
      name: 'USDC',
      subtitle: 'USD Coin',
      logo: require('@/assets/images/chain-logo/USDC.png'),
    },
  ]
  return (
    <View className="px-3">
      {options.map((item, index) => (
        <TouchableOpacity key={`slect-asset-${index}`} className="flex-row items-center gap-3 mb-6">
          <Image source={item.logo} className="w-[30px] h-[30px] rounded-full" />
          <View className="flex-col gap-1">
            <Text className="text-[--color-text] text-[16px] font-[500]">
              {item.name}
            </Text>
            <Text className="text-[--color-text-subtle] text-[12px] font-[400]">
              {item.subtitle}
            </Text>
          </View>
        </TouchableOpacity>
      ))}

    </View>
  )
}
