import { Pressable, StyleSheet } from 'react-native'
import { useEffect, useState } from 'react'
import { HStack } from '@/components/ui'
import { useTranslation } from 'react-i18next'
import { useNavigation } from '@react-navigation/native'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import { useToast } from '@/hooks/useToast.jsx'
import FavoriteIcon from '@/assets/icon/FavoriteIcon'
import Icon from '@/components/Icon'
import { favoriteAdd, favoriteCheck, favoriteDelete } from '@/api/us-trade.js'
import { proportionalScale } from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)

const DetailTopBar = ({ currentUS, detailInfo = {}, showChartButton = true }) => {
    const { t } = useTranslation()
    const navigation = useNavigation()
    const { requireLogin } = useRequireLogin()
    const toast = useToast()
    const [isFavorite, setIsFavorite] = useState(currentUS?.is_favorite || false)

    useEffect(() => {
        setIsFavorite(currentUS?.is_favorite || false)
    }, [currentUS?.is_favorite, currentUS?.symbol])

    useEffect(() => {
        if (!currentUS?.symbol) return
        getFavoriteCheck()
    }, [currentUS?.symbol])

    const getFavoriteCheck = async () => {
        const params = {
            symbol: currentUS.symbol,
            type: 1,
        }

        const res = await favoriteCheck(params)
        if (res.extra.code == 0) {
            setIsFavorite(res.data.is_favorite)
        }
    }

    const handleFollow = async () => {
        requireLogin(
            async () => {
                if (!currentUS?.symbol) return

                try {
                    if (isFavorite) {
                        setIsFavorite(false)

                        await favoriteDelete({
                            symbol: currentUS.symbol,
                            type: 1,
                        })
                        toast.show({
                            message: t('trade_tutorials_tooltips_remove_from_favorites'),
                            duration: 2000,
                            position: 'center',
                            offset: -20,
                        })
                    } else {
                        setIsFavorite(true)

                        await favoriteAdd({
                            symbol: currentUS.symbol,
                            type: 1,
                        })
                        toast.show({
                            message: t('stonks_add_to_favorites'),
                            duration: 2000,
                            position: 'center',
                            offset: -20,
                        })
                    }

                    getFavoriteCheck()
                } catch (error) {
                    setIsFavorite(isFavorite)
                    toast.show({
                        message: error?.message || t('commonall_error_toast'),
                        type: 'error',
                    })
                }
            },
            { stack: 'Stonks100DetailsV2' },
        )
    }

    const handleChartPress = () => {
        const payload =
            currentUS && Object.keys(currentUS).length > 0
                ? currentUS
                : detailInfo && Object.keys(detailInfo).length > 0
                  ? detailInfo
                  : null

        if (!payload?.symbol) return

        navigation.navigate('Stonks100ChartDetailsV2', payload)
    }

    return (
        <HStack className="justify-between items-center px-4 w-full">
            <Pressable onPress={() => navigation.goBack()}>
                <Icon size={20} className="text-[--color-text]" icon="&#xe6e1;" />
            </Pressable>
            <HStack className="gap-2 justify-end items-center">
                <Pressable
                    onPress={handleFollow}
                    className="flex-row justify-center items-center"
                    style={styles.favoriteButton}
                >
                    <FavoriteIcon
                        size={22}
                        borderColor={isFavorite ? '#FEAE2B' : '#afafaf'}
                        fillColor={isFavorite ? '#FEAE2B' : '#fff'}
                    />
                </Pressable>
                {showChartButton ? (
                    <Pressable
                        onPress={handleChartPress}
                        className="flex-row justify-center items-center"
                        style={styles.favoriteButton}
                    >
                        <Icon size={20} className="text-[--color-text]" icon="&#xe671;" />
                    </Pressable>
                ) : null}
            </HStack>
        </HStack>
    )
}

const styles = StyleSheet.create({
    favoriteButton: {
        borderRadius: scaleUp(4),
        padding: scaleUp(4),
    },
})

export default DetailTopBar
