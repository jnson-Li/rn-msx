import React, { forwardRef, useCallback, useImperativeHandle, useRef, useState } from 'react'
import { TouchableOpacity, View, Pressable } from 'react-native'
import BottomCard from '@/components/BottomCard'
import { proportStyles } from '@/styles/proportStyles'
import { RightArrow2, SuccessIcon2, Tips, HistoryIcon, CopyIcon2, SelectIcon } from '@/assets/icon'
import AppText from '@/components/AppText'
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
    // console.log('dialogData', dialogData)
    return (
        <BottomCard
            ref={bottomSheetRef}
            // scrollEnabled={false}
            // enableDynamicSizing={false}
        >
            <View className="" style={proportStyles.pt20}>
                {dialogData.options.map((item) => {
                    const isActive = item.key === dialogData.selectedKey
                    return (
                        <Pressable
                            key={item.key}
                            onPress={() => handleSelect(item)}
                            style={[proportStyles.pb20]}
                            className="w-full  flex-row items-center justify-between"
                        >
                            <AppText fontFamily="medium"
                                style={proportStyles.fs16}
                                className="text-[--color-text] font-[500] leading-normal"
                            >
                                {item.label}
                            </AppText>
                            {isActive && (
                                <View
                                    style={[proportStyles.w16, proportStyles.h16]}
                                    className="rounded-full bg-[--color-text] items-center justify-center"
                                >
                                    <SuccessIcon2 size={11} />
                                </View>
                            )}
                        </Pressable>
                    )
                })}
            </View>
        </BottomCard>
    )
})

export default ContractOrderCurrencyDialog
