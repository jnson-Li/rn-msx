import { Text, View, Image, Box } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { getMarketList } from '../../api/market'
import { useEffect } from 'react'
import { ENV } from '../../utils/constants'
import { useSelector, useDispatch } from 'react-redux'

export default function HomePage() {
    const { t, i18n } = useTranslation()

    useEffect(() => {
        // getMarketList().then((res) => {
        //     console.log('请求结果', res)
        // })
        console.log('ENV环境变量url', ENV.baseUrl)
    }, [])

    return (
        <View className="h-full w-full bg-[--bg-color] text-[--text-color]">
            <View className="flex-row justify-between items-center px-4">
                <Image
                    source={require('../../assets/images/other-logo.png')}
                    className="w-44"
                    resizeMode="contain"
                />
                <Text style={{ fontFamily: 'iconfont' }} className="iconfont text-[20px]">
                    &#xe625;
                </Text>
            </View>
            <View className="flex-1">
                <View className="w-full flex-row justify-between items-center">
                    <View className="p-4 flex-row justify-between w-40">
                        <Text className="text-[--text-color] text-[18px]">
                            {t('swaptrade_top_tab_market')}
                        </Text>
                        <Text className="text-[--text-color] text-[18px]">
                            {t('swaptrade_market_tab_collection')}
                        </Text>
                    </View>
                    <View className="p-4 flex-row justify-between items-center w-24">
                        <Text style={{ fontFamily: 'iconfont' }} className="iconfont text-[20px]">
                            &#xe620;
                        </Text>
                        <Text style={{ fontFamily: 'iconfont' }} className="iconfont text-[20px]">
                            &#xe61e;
                        </Text>
                    </View>
                </View>
                <View className="w-full px-4 flex-row justify-between items-center">
                    <View className="w-44 flex-row justify-between items-center">
                        <View className="flex flex-row items-center gap-1 h-6 ">
                            <Text className="text-[12px] text-[--color-text-weak]">
                                {t('swaptrade_charts_tab_24h')}
                            </Text>
                            <Text
                                style={{ fontFamily: 'iconfont' }}
                                className="iconfont text-[14px] text-[--color-text-weak] leading-7"
                            >
                                &#xe640;
                            </Text>
                        </View>
                        <Text className="h-4 border-r border-[--color-text-weak]"></Text>
                        <View className="flex flex-row items-center gap-1 h-6">
                            <Text
                                style={{ fontFamily: 'iconfont' }}
                                className="iconfont text-[14px] text-[--color-text-weak] leading-7"
                            >
                                &#xe619;
                            </Text>
                            <Text className="text-[12px] text-[--color-text-weak]">
                                {t('swaptrade_market_segmentedctl_trending')}
                            </Text>
                            <Text
                                style={{ fontFamily: 'iconfont' }}
                                className="iconfont text-[14px] text-[--color-text-weak] leading-7"
                            >
                                &#xe640;
                            </Text>
                        </View>
                    </View>
                    <View className="flex-row items-center justify-center w-14 h-8 rounded-3xl bg-[--color-background-primary100]">
                        <Image
                            source={require('../../assets/images/small-picture.png')}
                            className="w-4"
                            resizeMode="contain"
                        />
                        <Text
                            style={{ fontFamily: 'iconfont' }}
                            className="iconfont text-[14px] text-[--color-text-weak] leading-7"
                        >
                            &#xe62a;
                        </Text>
                    </View>
                </View>
            </View>
        </View>
    )
}
