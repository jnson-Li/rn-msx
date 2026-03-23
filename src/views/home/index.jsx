import { Text, View, TouchableOpacity, Dimensions, Platform, RefreshControl } from 'react-native'

import { useIsFocused } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { useEffect, useState, useRef, useMemo, useCallback } from 'react'
import { HStack, VStack } from '@/components/ui'
import { useSelector, useDispatch } from 'react-redux'
import Icon from '@/components/Icon'
import { Image } from 'expo-image'
import Stonks100List from '@/views/home/components/Stonks100List'
import { useNavigation } from '@react-navigation/core'
import AlignAndroidText from '@/components/AlignAndroidText'
// import AsyncStorage from '@react-native-async-storage/async-storage'

import HomeHead from './components/HomeHead'
import HomeSwiper from './components/HomeSwiper'

import { useRemountRefresh } from '@/hooks/useRemountRefresh'
import HomeScreenMarketBlock from './components/HomeScreenMarketBlock'
import { ScrollView } from 'react-native'

import HomeMessage from '../../assets/icon/HomeMessage'
import HomeService from '../../assets/icon/HomeService'
import FilterIcon from '@/assets/icon/FilterIcon'

export default function HomePage() {
    const dispatch = useDispatch()
    const isFocused = useIsFocused()
    const { t, i18n } = useTranslation()
    const navigation = useNavigation()
    const { theme, showBalance, isLoggedIn } = useSelector((state) => state.user)
    const { refreshKey, refreshControlProps, triggerRefresh } = useRemountRefresh()

    const favoriteSymbols = useSelector((state) => state.favorite.favoriteSymbols)

    return (
        <View key={refreshKey} className="flex-1 bg-[--bg-color] pt-4  px-4">
            <View className="flex-row items-center justify-between h-12 gap-3 ">
                <TouchableOpacity
                    className="bg-[#393939] rounded-full"
                    onPress={() => navigation.navigate('PersonalCenter')}
                >
                    <Image
                        source={require('@/assets/images/homeImgs/avatar.png')}
                        style={{ width: 28, height: 28 }}
                    />
                </TouchableOpacity>

                {/* <HStack
                    className="flex h-[36px] flex-1  items-center gap-2 rounded-full border border-[--color-border-line] bg-[--color-background-primary50]"
                    onClick={() => navigate('/market')}
                >
                    <Icon size={20} className="ml-4 text-[--color-text]" icon="&#xe620;" />

                    <AlignAndroidText className="text-[14px] text-[--color-text-subtle-weak]">
                        {t('toptabs_search')}
                    </AlignAndroidText>
                </HStack>
                <TouchableOpacity
                onPress={() => navigation.push('HomeDrawer')}
                >
                    <HomeService />
                </TouchableOpacity>
                <TouchableOpacity
                onPress={() => navigation.push('HomeDrawer')}
                >
                    <HomeMessage />
                </TouchableOpacity> */}
            </View>

            <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
                <HomeHead navigation={navigation} />
                <HomeSwiper navigation={navigation} />

                <HomeScreenMarketBlock navigation={navigation} />
            </ScrollView>
        </View>
    )
}
