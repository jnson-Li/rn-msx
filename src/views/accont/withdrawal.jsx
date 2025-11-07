import React, { useState, useLayoutEffect, useCallback, useRef, useMemo } from 'react'
import { View, Text, TouchableOpacity, TouchableWithoutFeedback, Image, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { HistoryIcon, DownArrow, Tips, CloseIcon, SuccessIcon2 } from '@/assets/icon'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import { useSelector } from 'react-redux'
import BottomCard from '@/components/BottomCard';
import { useForm } from 'react-hook-form';
import FormField from '@/components/FormField.jsx';
import { PublicKey } from '@solana/web3.js'
import Button from '@/components/Button'
import ModalAlert from '@/components/ModalAlert'
import { stockWithdraw } from '@/api/us-trade.js'

export default function withdrawalScreen({ route, navigation }) {
  const { theme } = useSelector((state) => state.user)
  const [visible, setVisible] = useState(false)
  // 输入框聚焦状态
  const [addressInputFocused, setAddressInputFocused] = useState(null);
  const [networkInputFocused, setNetworkInputFocused] = useState(null);
  const [amountInputFocused, setAmountInputFocused] = useState(null);

  const [selectChain, setSelectChain] = useState(0) //设置选择的链;
  const selectNetworkCardRef = useRef(null)
  const [successPage, setSuccessPage] = useState(false)
  const insets = useSafeAreaInsets()
  const withdrawalInfo = route.params
  const { control, handleSubmit, formState: { errors }, watch, reset, getValues, setValue } = useForm({
    defaultValues: {
      address: '',
      network: '',
      amount: '',
    },
    mode: 'onBlur', // onChange
  });
  const { t } = useTranslation()
  // 设置导航栏
  useLayoutEffect(() => {
    navigation.setOptions({
      title: '提现' + withdrawalInfo.name,
      headerRight: () => (
        <TouchableOpacity onPress={() => {
          navigation.navigate('HistoryPop', {
            name: t('stonks_receive_history'),
            type: 'send'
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
    // 选择非USDT的时候,默认BASE链
    setValue('network', symboyType(withdrawalInfo.name).isdisable ? selectNetwork[2].name : selectNetwork[selectChain].name)
    console.log("withdrawalInfo", withdrawalInfo);
  }, [navigation, withdrawalInfo])

  const selectNetwork = useMemo(() => {
    return [
      {
        name: 'SOL (Solana)',
        icon: require('@/assets/images/chain-logo/SOL.png'),
        handlingfee: '0.00004 SOL≈ $30.748175', // 手续费
        moneytime: '≈1分钟', // 到账时间
        ChainId: '501',
      },
      {
        name: 'BSC (BNB Chain)',
        icon: require('@/assets/images/chain-logo/BSC.png'),
        handlingfee: '0.00004 BSC≈ $30.748175', // 手续费
        moneytime: '≈3分钟',
        ChainId: '56',
      },
      {
        name: 'BASE (Base Chain)',
        icon: require('@/assets/images/chain-logo/Base.png'),
        handlingfee: '0.00004 SOL≈ $30.748175',
        moneytime: '≈5分钟',
        ChainId: '8453',
      }
    ]
  }, [])

  const symboyType = (symbol) => {
    if (symbol === 'USDT') {
      return {
        symbol: 'USDT',
        isdisable: false
      }
    } else {
      return {
        symbol: symbol + '.M',
        isdisable: true
      }
    }
  }

  const handleNetworkFee = useCallback(() => {
    setVisible(!visible)
  }, [visible])

  const handleAddressValidation = useCallback((value) => {
    // 以太坊
    if (/^0x[a-fA-F0-9]{40}$/.test(value)) return true
    // Solana
    try {
      new PublicKey(value)
      return true
    } catch (e) {
      return '请填写正确的地址'
    }
  }, [])

  const buttonIsDisabled = useCallback(() => {
    const address = watch('address')
    const network = watch('network')
    const amount = watch('amount')
    const isAddressValid = handleAddressValidation(address) === true
    const isNetworkSelected = network !== ''
    const isAmountValid = parseFloat(amount) > 0
    return Boolean(!(isAddressValid && isNetworkSelected && isAmountValid))
  }, [watch, handleAddressValidation])

  const onSubmit = useCallback((data) => {
    const { address, amount } = data
    const params = {
      coin: symboyType(withdrawalInfo.name).symbol,
      addressTo: address,
      amount: parseFloat(amount),
      chainType: Number(selectNetwork[selectChain].ChainId),
    }
    console.log("params", params);
    stockWithdraw(params).then((res) => {
      console.log('[ 提现申请 ] >', res)
      if (res.extra.code == 0) {
        setSuccessPage(true)
      } else {
        // showAlert(res.extra.msg, { type: 'error' })
      }
    }).catch((error) => {
      console.error('[ 提币失败 ] >', error)
    })
    console.log('提交提现申请', data, params)
  }, [selectChain])

  const handleSuccessConfirm = useCallback(() => {
    navigation.navigate('BottomTabs', { screen: 'AccontPage' })
  }, [navigation])

  if (successPage) {
    return (
      <View className="flex-col items-center justify-center flex-1 px-3" style={{ paddingBottom: insets.bottom + 32 }}>
        {/* <Text className="text-[--color-text] font-[600] text-[18px] leading-5">提现申请成功</Text> */}
        <View className="flex-col items-center justify-center flex-1 gap-6">
          <View className="w-[100px] h-[100px] rounded-full bg-[--color-text-green] justify-center items-center mb-6">
            <SuccessIcon2 size={48} />
          </View>
          <Text className="text-[--color-text] font-[600] text-[18px] leading-5">提现申请已提交</Text>
          <Text className="text-[--color-text-weak] font-[400] text-[14px] leading-4 text-center">
            提现将在 1 分钟内确认
            如遇链上拥堵可能导致延迟，若资金未到账，请提供您的登录邮箱并联系客服，我们将立即核查处理

          </Text>
        </View>
        <View className="w-full">
          <Button
            type="black"
            title="好的"
            onPress={handleSuccessConfirm}
            fontColor="--bg-color"
            borderRadius={8}
          />
        </View>
      </View>
    )
  }

  return (
    <>
      <View className="flex-col justify-between flex-1 px-3" style={{ paddingBottom: insets.bottom + 32 }}>
        <View>
          <FormField
            label="提现地址"
            name="address"
            control={control}
            rules={{
              required: "提现地址不能为空",
              validate: handleAddressValidation
            }}
            placeholder="长按粘贴地址"
            errors={errors}
            onFocus={setAddressInputFocused}
            onBlur={() => setAddressInputFocused(null)}
            focusedField={addressInputFocused}
            rightSlot={
              <TouchableOpacity
                onPress={() => {
                  setValue('address', '')
                }}>
                <CloseIcon />
              </TouchableOpacity>}
          />
          <FormField
            label="提现网络"
            name="network"
            control={control}
            rules={{ required: "提现网络不能为空" }}
            placeholder="请选择提现网络"
            errors={errors}
            onFocus={setNetworkInputFocused}
            onBlur={() => setNetworkInputFocused(null)}
            focusedField={networkInputFocused}
            readOnly={true}
            rightSlot={
              <TouchableOpacity
                disabled={symboyType(withdrawalInfo.name).isdisable}
                hitSlop={20}
                onPress={() => {
                  selectNetworkCardRef.current?.open()
                }}>
                <View style={{ paddingTop: 15, marginRight: -3 }}>
                  <DownArrow />
                </View>
              </TouchableOpacity>}
          />
          <FormField
            label="提现数量"
            name="amount"
            control={control}
            rules={{
              required: "请输入提现数量",
              validate: value => parseFloat(value) > 0 || "提现数量必须大于0"
            }}
            keyboardType="numeric"
            placeholder="请输入提现数量"
            errors={errors}
            onFocus={setAmountInputFocused}
            onBlur={() => setAmountInputFocused(null)}
            focusedField={amountInputFocused}
            rightSlot={
              <View className="flex-row items-center">
                <Text className="text-[--color-text] font-[600] text-[14px] pr-3">USDT</Text>
                <TouchableOpacity
                  onPress={() => {
                    // console.log("全部");
                    setValue('amount', withdrawalInfo?.balance)
                  }}>
                  <Text className="font-[500] text-[14px]" style={{ color: jsTheme[theme].colorTextGreen }}>全部</Text>
                </TouchableOpacity>
              </View>
            }
          />
          <View className="flex-row justify-between">
            <Text className="text-[--color-text-subtle] font-[500] text-[12px]">折合: {'$ ' + (withdrawalInfo?.price ?? '0')}</Text>
            <Text className="text-[--color-text-subtle] font-[500] text-[12px]">可用: {withdrawalInfo?.balance ?? '0'}</Text>
          </View>
        </View>
        <View className="flex-col items-center">
          <View className="flex-col w-full gap-5">
            <View className="flex-row items-center justify-between">
              <TouchableOpacity onPress={handleNetworkFee}>
                <Text className="text-[--color-text] font-[600] text-[14px] leading-5"> 网络费用</Text>
                <View style={[styles.dotted]} />
              </TouchableOpacity>
              <Text className="text-[--color-text] font-[500] text-[14px] leading-5">0.5 USDT</Text>
            </View>
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-[--color-text] font-[600] text-[14px] leading-5"> 预计到账</Text>
              </View>
              <Text className="text-[--color-text] font-[600] text-[18px] leading-5">{Number(watch('amount')) - 0.05 > 0 ? Number(watch('amount')) - 0.05 : 0} USDT</Text>
            </View>
          </View>
          <View className="w-full mt-8">
            <Button
              type="black"
              title="提现"
              isDisabled={buttonIsDisabled()}
              onPress={handleSubmit(onSubmit)}
              fontColor="--bg-color"
              borderRadius={8}
            />
          </View>
        </View>
      </View>
      <BottomCard ref={selectNetworkCardRef} snapPoints={['70%']}>
        <View className="gap-6 px-6">
          <View className="flex-col gap-6 mt-6">
            <Text className="text-[--color-text] font-[600] text-[18px] leading-5">选择网络</Text>
          </View>
          <View className="flex-row gap-2 items-center bg-[--color-background-primary100] border border-[--color-border-line] rounded-[8px] px-4 py-3">
            <Tips size={14} />
            <Text className="text-[--color-text] font-[400] text-[12px] leading-5">请选择与资产接收平台一致的网络，否则资产可能丢失</Text>
          </View>
          {selectNetwork.map((item, index) => (
            <TouchableOpacity
              key={`network-chain-${index}`}
              className={`flex-col gap-2 p-4 border border-[${index == selectChain ? '--color-text' : '--color-border-line'}] rounded-[12px]`} onPress={() => {
                setSelectChain(index)
                setValue('network', item.name)
                selectNetworkCardRef.current?.close()
              }}
            >
              <View className="flex-row items-center gap-2">
                <Image source={item.icon} className="w-4 h-4"></Image>
                <Text className="text-[--color-text] font-[500] text-[16px] mb-1">{item.name}</Text>
              </View>
              <Text className="text-[--color-text-weak] font-[400] text-[12px]">手续费：{item.handlingfee}</Text>
              <Text className="text-[--color-text-weak] font-[400] text-[12px]">到账时间：{item.moneytime}</Text>
            </TouchableOpacity>
          ))}

        </View>
      </BottomCard >
      {/* 网络费用模态框 */}
      <ModalAlert visible={visible} onClose={handleNetworkFee} containerStyle={{ borderRadius: 20 }}>
        <View className="px-6" style={{ paddingTop: 32 }}>
          <View className="flex-col" style={{ gap: 24 }}>
            <View className="flex-row items-center justify-center">
              <Text className="text-[--color-text] text-[18px] font-[600] leading-[18px]">提现手续费说明</Text>
            </View>
            <View className="flex-row">
              <Text className="text-[--color-text] text-[14px] font-[400] leading-[20px]">提现时平台会代您向链上支付 Gas 费，因此会在您提交提现时直接扣除相应网络手续费，若选择 ETH 主网，当前费用为 3 USDT；若选择 BSC、BASE 或 SOL 网络，费用为 0.5 USDT</Text>
            </View>
            <TouchableOpacity className="flex-row justify-center border-[--color-background-primary100] border-t" onPress={handleNetworkFee}>
              <Text className=" text-[--color-text] text-[16px] font-[500] leading-[17px]" style={{ padding: 15 }}>好的</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ModalAlert>
    </>
  )
}

const styles = StyleSheet.create({
  dotted: {
    marginLeft: 3,
    height: 0.5,
    marginTop: 2,
    borderBottomWidth: 1,
    borderBottomColor: '#383838',
    borderStyle: 'dashed',
  },
})