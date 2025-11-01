import React, { useCallback, useState } from 'react'
import { View, Text, TouchableOpacity } from 'react-native'
import { Tips } from '@/assets/icon'
import Button from '@/components/Button'
import { useToast } from '@/hooks/useToast.jsx'
import ModalAlert from '@/components/ModalAlert'
export default function TradeHistoryScreen() {
  const [visible, setVisible] = useState(false)
  const toast = useToast()

  const handleBalanceTips = useCallback(() => {
    setVisible(!visible)
  }, [visible])

  const handelClaim = useCallback(() => {
    toast.show({
      message: '目前暂未开放，不可进行领取',
      duration: 2000,
      position: 'bottom',
      bgColor: 'subtle',
      textColor: 'white',
      offset: 80
    })
  })
  return (
    <>
      <View className="flex-col gap-3" >
        <View className="flex-row items-end gap-[4px]">
          <Text className="text-[--color-text] font-[500] text-[16px]">STONKS 质押</Text>
          <TouchableOpacity hitSlop={10} onPress={handleBalanceTips}>
            <Tips size={14} />
          </TouchableOpacity>
        </View>
        <View className="bg-[--color-border-header] rounded-[12px] border border-[--color-border-line] px-[16px] py-[12px]">
          <Text className="text-[--color-text] font-[600] text-[14px]">质押越多，获得奖励越多</Text>
          <View className="flex-row justify-between mt-2">
            <View className="flex-col gap-1">
              <Text className="text-[--color-text-weak] font-[500] text-[12px]">当前总质押量:42%</Text>
              <Text className="text-[--color-text-weak] font-[500] text-[12px]">STONKS 数量：0.0000</Text>
            </View>
            <View style={{ width: '30%' }} >
              <Button type="yellow" title="领取" height={32} isRounded onPress={handelClaim} />
            </View>
          </View>
        </View>
      </View>
      <ModalAlert visible={visible} onClose={handleBalanceTips} containerStyle={{ borderRadius: 20 }}>
        <View className="px-6" style={{ padding: 32 }}>

          <View className="flex-col gap-3">
            <View className="flex-row">
              <Text className="text-[--color-text] text-[14px] font-[400] leading-[20px]">质押期结束将会发放质押奖励，每次新的质押转入，将会更新质押期</Text>
            </View>
            <View className="flex-col gap-1">
              <Text className="text-[--color-text] text-[14px] font-[400] leading-[20px]">质押锁仓期: --</Text>
              <Text className="text-[--color-text] text-[14px] font-[400] leading-[20px]">您的质押结束日期: --</Text>
            </View>
          </View>
        </View>
      </ModalAlert>
    </>

  )
}
