import React from 'react'
import {
    Text,
    View,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    Button,
} from 'react-native'
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context'
import Icon from '@/components/Icon'
import logo from '@/assets/images/other-logo.png'
import { useSelector, useDispatch } from 'react-redux'
import { Image } from 'expo-image'
import { HStack, VStack } from '@/components/ui'
import { useNavigation } from '@react-navigation/core'
import { Divider } from '@/components/ui/divider'

const HomeDrawer = () => {
    const theme = useSelector((state) => state.user.theme)
    const navigation = useNavigation()

    return (
        <SafeAreaView className="w-full h-full">
            <HStack className="w-full bg-[--bg-color] items-center justify-between  px-4">
                <Image
                    source={theme == 'light' ? logo : logoDark}
                    style={{
                        width: 160,
                        height: 48,
                    }}
                    contentFit="contain"
                />
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Icon size={20} className=" text-[--color-text]" icon="&#xe63e;" />
                </TouchableOpacity>
            </HStack>
            <View className="border-b border-[--color-background-primary100]"></View>
            <VStack className="px-4 mt-4">
                <TouchableOpacity className="w-full h-12 rounded-full px-4 bg-[--color-text] items-center justify-center ">
                    <Text className="text-[--color-text-high] text-lg">连接钱包</Text>
                </TouchableOpacity>
                <View>
                    <TouchableOpacity>
                        <Text className="text-[--color-text] text-lg mt-4">行情</Text>
                    </TouchableOpacity>
                    <TouchableOpacity>
                        <Text className="text-[--color-text] text-lg mt-4">跨链桥</Text>
                    </TouchableOpacity>
                    <TouchableOpacity>
                        <Text className="text-[--color-text] text-lg mt-4">签到</Text>
                    </TouchableOpacity>
                    <TouchableOpacity>
                        <Text className="text-[--color-text] text-lg mt-4">关于STONKS</Text>
                    </TouchableOpacity>
                    <TouchableOpacity>
                        <Text className="text-[--color-text] text-lg mt-4">简体中文</Text>
                    </TouchableOpacity>
                    <TouchableOpacity>
                        <Text className="text-[--color-text] text-lg mt-4">深色模式</Text>
                    </TouchableOpacity>
                </View>
            </VStack>
        </SafeAreaView>
    )
}

export default HomeDrawer
