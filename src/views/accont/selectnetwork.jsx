import React, { use, useMemo, useRef, useCallback, useLayoutEffect } from 'react'
import { View, Text, TouchableOpacity, Image } from 'react-native'
import { Tips, RightArrow, HistoryIcon } from '@/assets/icon'
import { useSelector, useDispatch } from 'react-redux'
import BottomCard from '@/components/BottomCard'
import { useTranslation } from 'react-i18next'
export default function selectNetworkScreen({ route, navigation }) {
  const fillColor = useSelector((state) => state.user.theme === 'light' ? '#000' : '#fff')
  const selectNetWorkExplain = useRef(null)
  const { name } = route.params
  const { t } = useTranslation()

  const slectNetWorkList = useMemo(() => [
    {
      netWork: 'SOL',
      subtitle: 'Solana',
      img: require('@/assets/images/chain-logo/SOL.png'),
      time: "≈3分钟"
    },
    {
      netWork: 'ETH',
      subtitle: 'Ethereum',
      img: require('@/assets/images/chain-logo/ETH.png'),
      time: "≈5分钟"
    },
    {
      netWork: 'BSC',
      subtitle: 'BNB Chain',
      img: require('@/assets/images/chain-logo/BSC.png'),
      time: "≈5分钟"
    },
    {
      netWork: 'Base',
      subtitle: 'Base Chain',
      img: require('@/assets/images/chain-logo/Base.png'),
      time: "≈5分钟"
    },
    {
      netWork: 'TRON',
      subtitle: 'TRONIX',
      img: require('@/assets/images/chain-logo/TRON.png'),
      time: "≈5分钟"
    },
  ], [])

  // 设置导航栏
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={() => {
          navigation.navigate('HistoryPop', {
            name: t('stonks_receive_history'),
            type: 'receive', // send:充币记录  receive:提币记录
          })
        }}
          style={{
            paddingTop: 5,
            paddingLeft: 8,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <HistoryIcon />
        </TouchableOpacity>
      )
    });
  }, [navigation])

  const handleSelectNetWork = useCallback((item) => {
    // 跳转充值页面
    navigation.navigate('rechargeScreen', { name, netWork: item.netWork })
  }, [name])

  return (
    <>
      <View className="px-3">
        <TouchableOpacity className="mt-4 mb-6 " onPress={() => { selectNetWorkExplain.current?.open() }}>
          <View className="px-5 py-3 rounded-[12px] border border-[--color-border-line] bg-[--color-border-header]">
            <View className="flex-row items-center gap-1 mb-2">
              <Tips size={14} fill={fillColor} />
              <Text className="text-[--color-text] font-[600] text-[14px]" style={{ lineHeight: 14 }}>如何选择正确的充值网络？</Text>
            </View>
            <View className="flex-row items-center justify-between py-1">
              <Text className="text-[--color-text-weak] font-[400] text-[12px]">请选择与收款人网络一致的网络</Text>
              <RightArrow size={22} />
            </View>
          </View>
        </TouchableOpacity>
        <View className="flex-row items-center justify-between mb-5">
          <Text className="text-[--color-text-weak] font-[400] text-[12px]">网络</Text>
          <Text className="text-[--color-text-weak] font-[400] text-[12px]">到账时间</Text>
        </View>
        {slectNetWorkList.map((item, index) => {
          return (
            <TouchableOpacity className="flex-row items-center gap-3 mb-6" key={`network-${index}`} onPress={() => { handleSelectNetWork(item) }}>
              <Image source={item.img} className="w-[30px] h-[30px] rounded-full" />
              <View className="flex-row items-center justify-between flex-1">
                <View className="flex-col gap-1">
                  <Text className="text-[--color-text] text-[16px] font-[500]">
                    {item.netWork}
                  </Text>
                  <Text className="text-[--color-text-subtle] text-[12px] font-[400]">
                    {item.subtitle}
                  </Text>
                </View>
                <Text className="text-[--color-text] font-[600] text-[14px]">{item.time}</Text>
              </View>
            </TouchableOpacity>
          )
        })}
      </View>
      <BottomCard ref={selectNetWorkExplain} snapPoints={['35%']}>
        <View className="px-6">
          <View className="flex-col gap-6 mt-6">
            <Text className="text-[--color-text] font-[600] text-[18px] leading-5 text-center">如何选择正确的充值网络？</Text>
            <Text className="text-[--color-text] font-[400] text-[14px] leading-5">
              当您充币时，请选择与发送资产平台一致的网络。例如，如果您通过 SOL 网络发送和接收资产，充币时请选择 SOL 网络。否则，您将可能面临资产损失
            </Text>
            <Text className="text-[--color-text] font-[400] text-[14px] leading-5">
              不确定充币网络？小额转账测试一下吧。转账成功后，再继续充币，这样操作更安全
            </Text>
          </View>
        </View>
      </BottomCard>
    </>
  )
}
