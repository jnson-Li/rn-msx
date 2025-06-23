import { View, Text, Pressable, Animated } from 'react-native'
import { useState, useRef, useEffect } from 'react'
import TopTabs from '@/components/Toptabs'
import { t } from 'i18next'
export default function DealPage() {
    return (
        <>
            <TopTabs
                tabs={[t('dela_cross_chain_bridge'), t('dela_spot'), t('dela_stonks100')]}
                onChange={(index) => console.log('切换到：', index)}
                className="w-2/3"
            >
                <View className="flex flex-row items-center justify-center px-4 bg-red-500">
                    <View>
                        <Text>1</Text>
                    </View>
                    <View>
                        <Text>2</Text>
                    </View>
                    <View>
                        <Text>3</Text>
                    </View>
                </View>
                <Text>现货</Text>
                <Text>STONKS100</Text>
            </TopTabs>
        </>
    )
}
