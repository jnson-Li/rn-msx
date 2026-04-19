import React from 'react'
import {
    View,
    Pressable,
} from 'react-native'
import { useState } from 'react'
import { Input, InputField } from '@/components/ui'
import Icon from '@/components/Icon'
import { jsTheme } from '@/theme/jstheme'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'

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
                <AppText className="text-[--color-text-weak] text-center py-4" fontFamily="regular">
                    没有搜索到
                </AppText>
            ) : (
                filteredData.map((item, index) => (
                    <Pressable
                        key={index}
                        className="flex-col gap-2 py-4"
                        onPress={() => {
                            props.getSearchValue(item)
                            props.handlePressclose()
                        }}
                    >
                        <AppText className="text-[--color-text] font-[500]" fontFamily="medium">
                            {item.symbol + '.M'}
                        </AppText>
                        <AppText className="text-[--color-text-weak] text-[14px]" fontFamily="regular">
                            {item.name + '- MSX'}
                        </AppText>
                    </Pressable>
                ))
            )}
        </View>
    )
}

export default SearchList
