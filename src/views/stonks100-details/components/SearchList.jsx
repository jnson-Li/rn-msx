import React from 'react'
import {
    Text,
    View,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    Dimensions,
} from 'react-native'
import { Image } from 'expo-image'
import avatar from '@/assets/images/avatar.png'
import SOL from '@/assets/images/chain-logo/SOL.png'
import { useEffect, useState, useRef } from 'react'
import { HStack, VStack } from '@/components/ui'
import { Input, InputField } from '@/components/ui'
import Icon from '@/components/Icon'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'

const SearchList = (props) => {
    const { t, i18n } = useTranslation()

    // const [data, setData] = useState([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    const theme = useSelector((state) => state.user.theme)
    const [searchText, setSearchText] = useState('') // 存储搜索框输入的内容
    const [isFocus, setIsFocus] = useState(false)

    // 过滤数据：name 或 symbol 包含搜索文本（不区分大小写）
    const filteredData = props.data.filter((item) => {
        const searchLower = searchText.toLowerCase()
        return (
            item.name.toLowerCase().includes(searchLower) ||
            item.symbol.toLowerCase().includes(searchLower)
        )
    })

    return (
        <View>
            <Input
                className={`mb-4 rounded-3xl h-12 bg-[--color-background-primary100] ${isFocus ? '' : 'border-0'} `}
                variant="outline"
                size="md"
                isDisabled={false}
                isInvalid={false}
                isReadOnly={false}
                onFocus={() => setIsFocus(true)}
                onBlur={() => setIsFocus(false)}
            >
                <Icon size={20} className="ml-4 text-[--color-text]" icon="&#xe620;" />
                <InputField
                    className="text-[--color-text-subtle]"
                    placeholderTextColor={
                        theme == 'dark'
                            ? jsTheme.dark.colorTextSubtle
                            : jsTheme.light.colorTextSubtle
                    }
                    placeholder={t('stonks_search_name_or_code')}
                    value={searchText}
                    onChangeText={(text) => setSearchText(text)}
                />
            </Input>
            {filteredData.length === 0 ? (
                <Text className="text-[--color-text-weak] text-center py-4">没有搜索到</Text>
            ) : (
                filteredData.map((item, index) => (
                    <TouchableOpacity
                        key={index}
                        className="flex-col gap-2 py-4"
                        onPress={() => {
                            props.getSearchValue(item)
                            props.handlePressclose()
                        }}
                    >
                        <Text className="text-[--color-text] font-[500]">{item.symbol + '.M'}</Text>
                        <Text className="text-[--color-text-weak] text-[14px]">
                            {item.name + '- MyStonks'}
                        </Text>
                    </TouchableOpacity>
                ))
            )}
        </View>
    )
}

export default SearchList
