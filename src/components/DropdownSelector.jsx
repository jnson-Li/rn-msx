import React, { useState, useEffect } from 'react'
import {
    View,
    TouchableOpacity,
    Text,
    StyleSheet,
    Dimensions,
    TouchableWithoutFeedback,
    Image,
} from 'react-native'
import Icon from './Icon'
import SOL from '@/assets/images/chain-logo/SOL.png'
import ETH from '@/assets/images/chain-logo/ETH.png'
import BSC from '@/assets/images/chain-logo/BSC.png'
import Base from '@/assets/images/chain-logo/Base.png'
import TRON from '@/assets/images/chain-logo/TRON.png'

const DropdownSelector = ({ onSelect, isVisible }) => {
    const [buttonPosition, setButtonPosition] = useState({ x: 0, y: 0 })
    const { isVisibleChainSelector, dropdownSelectorOpen, dropdownSelectorClose } = isVisible
    const [currentChain, setCurrentChain] = useState({ label: SOL, value: 'SOL' })

    const getButtonPosition = (event) => {
        setButtonPosition({
            x: event.nativeEvent.layout.x,
            y: event.nativeEvent.layout.y + event.nativeEvent.layout.height + 10, // 适当调整位置
        })
    }
    const [chainList, setItems] = useState([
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
    ])

    const handleSelect = (option) => {
        onSelect(option)
        dropdownSelectorClose()
    }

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

            {isVisibleChainSelector && (
                <TouchableWithoutFeedback onPress={() => dropdownSelectorClose()}>
                    <View style={styles.overlay} />
                </TouchableWithoutFeedback>
            )}

            {isVisibleChainSelector && (
                <View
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
        zIndex: 2,
    },
})

export default DropdownSelector
