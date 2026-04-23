import React from 'react'
import { TouchableOpacity, View, Pressable } from 'react-native'
import FavoriteIcon from '@/assets/icon/FavoriteIcon'
import { scale, ps } from '@/utils/size-matters'
import { useSelector } from 'react-redux'
const ContractDialogContractListItem = React.memo(
    ({
        item,
        onPressFavorite,
        onPressItem,
        itemContainerClassName = 'py-2.5 flex-1',
        children,
    }) => {
        const theme = useSelector((state) => state.user.theme)
        // console.log('item>>>>>>>>>>>>', item)
        return (
            <View className="flex-row items-center">
                <Pressable hitSlop={styles.favoriteHitSlop} onPress={() => onPressFavorite?.(item)}>
                    <FavoriteIcon
                        // borderColor={item.is_favorite || item.isFavorite ? '#FEAE2B' : '#afafaf'}
                        fill={
                            item.is_favorite || item.isFavorite
                                ? '#FEAE2B'
                                : theme === 'dark'
                                  ? '#000'
                                  : '#fff'
                        }
                        isCheck={item.is_favorite || item.isFavorite}
                    />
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
