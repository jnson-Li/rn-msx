import React, { useRef } from 'react'
import { View, TextInput, Pressable } from 'react-native'
import AppText from '@/components/AppText'
// import TradingViewWebView from '@/views/tradingview/TradingViewWebView'
import TradingViewWebView from '@/views/tradingview/index'

export default function TestComponents() {
    const inputRef = useRef(null)

    return (
        <View style={{ flex: 1 }} className="bg-[--bg-color]">
            <View className="px-4 py-3 gap-2">
                <TextInput
                    ref={inputRef}
                    placeholder="请输入"
                    className="border border-[--border-color] rounded-lg px-3 py-2 text-[--text-color]"
                    placeholderTextColor="#888"
                />
                <Pressable
                    onPress={() => inputRef.current?.focus()}
                    className="bg-[--primary-color] py-3 rounded-lg items-center active:opacity-80"
                >
                    <AppText fontFamily="medium" className="text-white font-medium">聚焦输入框</AppText>
                </Pressable>
            </View>

            {/* <TradingViewWebView
                symbol="QNTM"
                sType={1}
                style={{ flex: 1 }}
            /> */}
        </View>
    )
}
