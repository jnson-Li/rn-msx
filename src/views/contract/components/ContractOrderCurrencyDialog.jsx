import React, { forwardRef, useCallback, useImperativeHandle, useRef, useState } from 'react'
import { Text, TouchableOpacity, View } from 'react-native'
import BottomCard from '@/components/BottomCard'
import { RightArrow2, SuccessIcon2, Tips, HistoryIcon, CopyIcon2, SelectIcon } from '@/assets/icon'
const ContractOrderCurrencyDialog = forwardRef((props, ref) => {
    const bottomSheetRef = useRef(null)
    const [dialogData, setDialogData] = useState({
        options: [],
        selectedKey: '',
        onSelect: null,
    })

    const handleSelect = useCallback(
        (item) => {
            dialogData?.onSelect?.(item)
            bottomSheetRef.current?.close()
        },
        [dialogData],
    )

    useImperativeHandle(ref, () => ({
        open: ({ options = [], selectedKey = '', onSelect } = {}) => {
            setDialogData({
                options,
                selectedKey,
                onSelect,
            })
            bottomSheetRef.current?.open()
        },
        close: () => {
            bottomSheetRef.current?.close()
        },
    }))
    console.log('dialogData', dialogData)
    return (
        <BottomCard
            ref={bottomSheetRef}
            snapPoints={['25%']}
            // scrollEnabled={false}
            // enableDynamicSizing={false}
        >
            <View className="px-[24px]" style={{ paddingTop: 24 }}>
                {dialogData.options.map((item) => {
                    const isActive = item.key === dialogData.selectedKey
                    return (
                        <TouchableOpacity
                            key={item.key}
                            onPress={() => handleSelect(item)}
                            className="w-full pb-[20px] flex-row items-center justify-between"
                        >
                            <Text className="text-[--color-text] text-[16px] font-[500] leading-normal">
                                {item.label}
                            </Text>
                            {isActive && (
                                <View className="w-[16px] h-[16px] rounded-full bg-[--color-text] items-center justify-center">
                                    <SuccessIcon2 size={11} />
                                </View>
                            )}
                        </TouchableOpacity>
                    )
                })}
            </View>
        </BottomCard>
    )
})

export default ContractOrderCurrencyDialog
