import { useState, useEffect, useMemo } from 'react'

import { useTranslation } from 'react-i18next'
import { useSelector, useDispatch } from 'react-redux'
import {
    Text,
    View,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    Dimensions,
} from 'react-native'
import { HStack } from '@/components/ui'
import ContractCollectionList from '@/views/market/components/ContractCollectionList'
import FavoriteList from './FavoriteList'
const SelfSelectedList = ({
    navigation,
    Stext,
    outerScrollY,
    headerHeight,
    outerRef,
    scrollEnabled,
}) => {
    const { t, i18n } = useTranslation()
    const [loading, setLoading] = useState(false)
    const [tags, setTags] = useState(1)
    const theme = useSelector((state) => state.user.theme)
    const items = useMemo(
        () => [
            {
                key: 1,
                label: t('dela_spot'),
            },
            {
                key: 2,
                label: t('trade_chart_function_filter_options_futures'),
            },
        ],
        [t, i18n.language],
    )

    return (
        <View className="flex-1">
            <HStack className="items-center w-full gap-4 my-4">
                {items.map((item, index) => {
                    return (
                        <TouchableOpacity
                            key={index}
                            onPress={() => {
                                setTags(item.key)
                            }}
                        >
                            <Text
                                className={`${tags == item.key ? 'text-[--color-text]' : 'text-[--color-text-subtle]'} text-[16px] font-medium `}
                            >
                                {item.label}
                            </Text>
                        </TouchableOpacity>
                    )
                })}
            </HStack>
            {tags == 1 ? (
                <FavoriteList
                    Stext={Stext}
                    outerScrollY={outerScrollY}
                    headerHeight={headerHeight}
                    outerRef={outerRef}
                    scrollEnabled={scrollEnabled}
                    navigation={navigation}
                />
            ) : (
                <ContractCollectionList
                    Stext={Stext}
                    outerScrollY={outerScrollY}
                    headerHeight={headerHeight}
                    outerRef={outerRef}
                    scrollEnabled={scrollEnabled}
                    navigation={navigation}
                />
            )}
        </View>
    )
}
export default SelfSelectedList
