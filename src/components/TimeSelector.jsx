import React, { useState, useContext, forwardRef, useImperativeHandle } from 'react'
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
import { useTranslation } from 'react-i18next'

const TimeSelector = ({ isVisible }) => {
    const { t, i18n } = useTranslation()
    const timeList = [
        {
            value: t('swaptrade_market_dropdown_5m'),
        },
        {
            value: t('swaptrade_market_dropdown_1h'),
        },
        {
            value: t('swaptrade_market_dropdown_4h'),
        },
        {
            value: t('swaptrade_market_dropdown_24h'),
        },
    ]
    const [buttonPosition, setButtonPosition] = useState({ x: 0, y: 0 })
    const { isVisibleTimeSelector, timeSelectorOpen, timeSelectorClose } = isVisible
    const [currentChain, setCurrentChain] = useState(timeList[3].value)

    const getButtonPosition = (event) => {
        setButtonPosition({
            x: event.nativeEvent.layout.x,
            y: event.nativeEvent.layout.y + event.nativeEvent.layout.height + 10, // 适当调整位置
        })
    }

    return (
        <View>
            <TouchableOpacity
                onPress={() => {
                    timeSelectorOpen()
                }}
                onLayout={getButtonPosition}
            >
                <View className="flex flex-row items-center h-6 gap-1 ">
                    <Text className="text-[12px] text-[--color-text-weak]">{currentChain}</Text>
                    <Icon className=" text-[--color-text-weak]" size={14} icon="&#xe640;" />
                </View>
            </TouchableOpacity>

            {isVisibleTimeSelector && (
                <View
                    className="bg-[--color-background-primary100] z-[100]"
                    style={[
                        styles.dropdownContainer,
                        {
                            position: 'absolute',
                            top: buttonPosition.y,
                            left: buttonPosition.x,
                            maxHeight: Dimensions.get('window').height * 0.6,
                            width: Dimensions.get('window').width * 0.2,
                        },
                    ]}
                >
                    {timeList.map((item, index) => (
                        <TouchableOpacity
                            className="m-2"
                            key={index}
                            onPress={() => {
                                timeSelectorClose()
                                setCurrentChain(item.value)
                                console.log('[ item.value ] >', item.value)
                            }}
                        >
                            <View
                                className={`px-2 flex-row items-center justify-start w-full h-8 rounded-lg ${currentChain == item.value ? 'bg-[--color-background-primary300]' : ''}`}
                            >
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

export default TimeSelector
