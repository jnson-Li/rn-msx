import React from 'react'
import { TouchableOpacity, View, Pressable } from 'react-native'
import FavoriteIcon from '@/assets/icon/FavoriteIcon'
import { scale, ps } from '@/utils/size-matters'
const ContractDialogContractListItem = React.memo(
    ({
        item,
        onPressFavorite,
        onPressItem,
        itemContainerClassName = 'py-2.5 flex-1',
        forceDark = false,
        children,
    }) => {
        const isFavorite = item.is_favorite || item.isFavorite
        const favoriteIconProps = forceDark
            ? {
                  fill: isFavorite ? '#FEAE2B' : '#000000',
                  borderColor: isFavorite ? '#FEAE2B' : '#ffffff',
              }
            : {
                  fill: isFavorite ? '#FEAE2B' : undefined,
                  borderColor: isFavorite ? '#FEAE2B' : undefined,
              }

        // console.log('item>>>>>>>>>>>>', item)
        return (
            <View className="flex-row items-center">
                <Pressable hitSlop={styles.favoriteHitSlop} onPress={() => onPressFavorite?.(item)}>
                    <FavoriteIcon {...favoriteIconProps} isCheck={isFavorite} />
                </Pressable>
                <Pressable
                    onPress={() => onPressItem?.(item)}
                    className={itemContainerClassName}
                    style={{ paddingRight: 0, paddingHorizontal: ps(12) }}
                >
                    {children}
                </Pressable>
            </View>
        )
    },
)

const styles = {
    favoriteHitSlop: { top: scale(20), bottom: scale(20), left: scale(20), right: scale(20) },
}

export default ContractDialogContractListItem
