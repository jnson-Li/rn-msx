import { RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native'
import { Image } from 'expo-image'
import { useNavigation } from '@react-navigation/core'
import HomeHead from './components/HomeHead'
import HomeSwiper from './components/HomeSwiper'
import { useRemountRefresh } from '@/hooks/useRemountRefresh'
import HomeScreenMarketBlock from './components/HomeScreenMarketBlock'
import { scale, verticalScale } from 'react-native-size-matters'

const styles = StyleSheet.create({
    page: {
        paddingTop: verticalScale(16),
        paddingHorizontal: scale(16),
    },
    header: {
        height: verticalScale(48),
        gap: scale(12),
    },
    avatarButton: {
        borderRadius: scale(999),
        minWidth: scale(36),
        minHeight: scale(36),
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatar: {
        width: scale(28),
        height: scale(28),
    },
})

export default function HomePage() {
    const navigation = useNavigation()
    const { refreshKey, refreshControlProps } = useRemountRefresh()

    return (
        <View key={refreshKey} className="flex-1 bg-[--bg-color]" style={styles.page}>
            <View className="flex-row items-center justify-between" style={styles.header}>
                <TouchableOpacity
                    className="bg-[#393939]"
                    style={styles.avatarButton}
                    onPress={() => navigation.navigate('PersonalCenter')}
                >
                    <Image
                        source={require('@/assets/images/homeImgs/avatar.png')}
                        style={styles.avatar}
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

            <ScrollView
                className="flex-1"
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl tintColor="#d9d9d9" {...refreshControlProps} />}
            >
                <HomeHead navigation={navigation} />
                <HomeSwiper navigation={navigation} />

                <HomeScreenMarketBlock navigation={navigation} />
            </ScrollView>
        </View>
    )
}
