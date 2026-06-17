import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
import { NoDataIcon } from '@/assets/icon'
import { proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'

const styles = StyleSheet.create({
    emptyContainer: {
        flex: 1,
        marginTop: proportionalVerticalScale(112),
    },
})
const NoDataComponent = ({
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
        <View className="flex-col items-center" style={styles.emptyContainer}>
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
                {customText || t('common_no_related_data')}
            </Text>
        </View>
    )
}

export default NoDataComponent
