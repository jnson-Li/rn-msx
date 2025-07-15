import React, { forwardRef, useEffect, useMemo, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import SettingRow from '@/components/SettingRow'
import BottomCard from '@/components/BottomCard'
import Button from '@/views/contract/components/button'
import { Pressable, Text, View } from 'react-native'

const ContractPreviewAssetsDialog = forwardRef((props, ref) => {
    return (
        <BottomCard ref={ref} snapPoints={['35%']}>
            <View className="flex-col gap-[20px] px-3 mb-[20px]">
                <SettingRow
                    leftContent={{
                        value: '合约资产总览',
                        size: 'lg',
                        weight: 'bold',
                    }}
                    rightContent={{
                        icon: (
                            <Pressable onPress={() => ref.current?.close()}>
                                <Icon size={22} color="--color-text" icon="&#xe63e;" />
                            </Pressable>
                        ),
                    }}
                />

                <View className="flex-col gap-[8px]">
                    <SettingRow
                        leftContent={{ value: '钱包余额', color: 'grey' }}
                        rightContent={{ value: '229.38 USD', weight: 'bold' }}
                    />
                    <SettingRow
                        leftContent={{ value: '合约资产估值', color: 'grey' }}
                        rightContent={{ value: '21829.38 USD', weight: 'bold' }}
                    />
                    <SettingRow
                        leftContent={{ value: '保证金', color: 'grey' }}
                        rightContent={{ value: '+0.38 USD', weight: 'bold', color: 'green' }}
                    />
                </View>
            </View>
            <View className="px-3 border-t border-[--color-background-primary100] pt-[20px] ">
                <Button
                    title="确认"
                    type="black"
                    isRounded
                    fontColor={'--bg-color'}
                    onPress={() => {
                        ref.current?.close()
                    }}
                ></Button>
            </View>
        </BottomCard>
    )
})

export default ContractPreviewAssetsDialog
