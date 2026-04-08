import React from 'react'
import { View, Text, Image } from 'react-native'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
import { NoDataIcon } from '@/assets/icon'

const EmptyDataComponent = ({
    showEmpty = false,
    customText = null,
    imageStyle = {},
    textStyle = {},
}) => {
    const theme = useSelector((state) => state.user.theme)
    const { t } = useTranslation()

    if (!showEmpty) {
        return null
    }

    return (
        <View className="flex-col items-center justify-center flex-1 py-8">
            {/* <Image
                source={theme === 'light' ? frameLightPic : frameDarkPic}
                style={{
                    width: 150,
                    height: 150,
                    ...imageStyle,
                }}
                resizeMode="contain"
            /> */}
            <NoDataIcon size={108} />
            <Text
                className="text-[12px] font-[400] text-center text-[--color-text-subtle] mt-[20px]"
                style={textStyle}
            >
                {customText || t('colisting_list_text_nodata')}
            </Text>
        </View>
    )
}

export default EmptyDataComponent
