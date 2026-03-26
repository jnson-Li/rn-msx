import React from 'react'
import { TouchableOpacity, View } from 'react-native'
import FavoriteIcon from '@/assets/icon/FavoriteIcon'

const ContractDialogContractListItem = React.memo(
    ({ item, onPressFavorite, onPressItem, itemContainerClassName = 'py-2.5 px-2 flex-1', children }) => {
        return (
            <View className="flex-row items-center">
                <TouchableOpacity hitSlop={20} onPress={() => onPressFavorite?.(item)}>
                    <FavoriteIcon
                        borderColor={item.is_favorite ? '#FEAE2B' : '#afafaf'}
                        fillColor={item.is_favorite ? '#FEAE2B' : '#fff'}
                        size={22}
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

export default ContractDialogContractListItem
