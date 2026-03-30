import React from 'react'
import { TouchableOpacity, View } from 'react-native'
import FavoriteIcon from '@/assets/icon/FavoriteIcon'
import { scale } from '@/utils/size-matters'

const ContractDialogContractListItem = React.memo(
    ({
        item,
        onPressFavorite,
        onPressItem,
        itemContainerClassName = 'py-2.5 px-2 flex-1',
        children,
    }) => {
        // console.log('item>>>>>>>>>>>>', item)
        return (
            <View className="flex-row items-center">
                <TouchableOpacity
                    hitSlop={styles.favoriteHitSlop}
                    onPress={() => onPressFavorite?.(item)}
                >
                    <FavoriteIcon
                        borderColor={item.is_favorite || item.favoriteType ? '#FEAE2B' : '#afafaf'}
                        fillColor={item.is_favorite || item.favoriteType ? '#FEAE2B' : '#fff'}
                        size={scale(22)}
                    />
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={() => onPressItem?.(item)}
                    className={itemContainerClassName}
                >
                    {children}
                </TouchableOpacity>
            </View>
        )
    },
)

const styles = {
    favoriteHitSlop: { top: scale(20), bottom: scale(20), left: scale(20), right: scale(20) },
}

export default ContractDialogContractListItem
