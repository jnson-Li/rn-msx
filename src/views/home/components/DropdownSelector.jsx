import React, { useState, useEffect } from 'react'
import {
    View,
    TouchableOpacity,
    Text,
    StyleSheet,
    Dimensions,
    TouchableWithoutFeedback,
    Image,
    ScrollView,
} from 'react-native'
import Icon from '@/components/Icon'
import SOL from '@/assets/images/chain-logo/SOL.png'
import ETH from '@/assets/images/chain-logo/ETH.png'
import BSC from '@/assets/images/chain-logo/BSC.png'
import Base from '@/assets/images/chain-logo/Base.png'
import TRON from '@/assets/images/chain-logo/TRON.png'

const DropdownSelector = ({ onSelect, isVisible }) => {
    const [buttonPosition, setButtonPosition] = useState({ x: 0, y: 0 })
    const [currentChain, setCurrentChain] = useState({ label: SOL, value: 'SOL' })
    const [isVisibleChainSelector, setisVisibleChainSelector] = useState(false)

    const dropdownSelectorOpen = () => {
        setisVisibleChainSelector(true)
    }
    const dropdownSelectorClose = () => {
        setisVisibleChainSelector(false)
    }

    const getButtonPosition = (event) => {
        setButtonPosition({
            x: event.nativeEvent.layout.x,
            y: event.nativeEvent.layout.y + event.nativeEvent.layout.height + 10, // 适当调整位置
        })
    }
    const chainList = [
        {
            label: SOL,
            value: 'SOL',
        },
        {
            label: BSC,
            value: 'BSC',
        },
        {
            label: ETH,
            value: 'ETH',
        },
        {
            label: Base,
            value: 'Base',
        },
        {
            label: TRON,
            value: 'TRON',
        },
    ]

    return (
        <View>
            <TouchableOpacity onPress={() => dropdownSelectorOpen()} onLayout={getButtonPosition}>
                <View className="flex-row items-center justify-center w-14 h-8 rounded-3xl bg-[--color-background-primary100]">
                    <Image
                        source={currentChain.label}
                        className="w-4 h-4 rounded-2xl"
                        resizeMode="contain"
                    />
                    <Icon
                        className="leading-7 text-[--color-text-subtle]"
                        size={14}
                        icon="&#xe62a;"
                    />
                </View>
            </TouchableOpacity>
            <ScrollView
                automaticallyAdjustKeyboardInsets={true}
                showsVerticalScrollIndicator={false}
                className="bg-[--color-background-primary100]"
                style={[
                    styles.dropdownContainer,
                    {
                        position: 'absolute',
                        top: buttonPosition.y,
                        right: buttonPosition.x,
                        maxHeight: Dimensions.get('window').height * 0.6,
                        width: Dimensions.get('window').width * 0.2,
                    },
                ]}
            >
                {isVisibleChainSelector && (
                    <View>
                        {chainList.map((item, index) => (
                            <TouchableOpacity
                                className="m-2"
                                key={index}
                                onPress={() => {
                                    setCurrentChain(item)
                                    dropdownSelectorClose()
                                }}
                            >
                                <View
                                    className={`px-2 flex-row items-center justify-start w-full h-8 rounded-lg ${currentChain.value == item.value ? 'bg-[--color-background-primary300]' : ''}`}
                                >
                                    <Image
                                        source={item.label}
                                        className="w-4 h-4 mr-1 rounded-2xl"
                                        resizeMode="contain"
                                    />
                                    <Text className="text-[--color-text] text-[12px]">
                                        {item.value}
                                    </Text>
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}
            </ScrollView>
        </View>
    )
}

const styles = StyleSheet.create({
    dropdownContainer: {
        borderRadius: 8,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
        zIndex: 10,
    },
})

export default DropdownSelector
