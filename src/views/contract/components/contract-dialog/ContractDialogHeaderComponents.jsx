import React from 'react'
import { View, Pressable, Text } from 'react-native'
import { proportStyles } from '@/styles/proportStyles'
import { t } from 'i18next'
import { scale, verticalScale } from '@/utils/size-matters'
import AppText from '@/components/AppText'
import AlignAndroidText from '@/components/AlignAndroidText'

const FAVORITE_CO_TYPE = {
    RWA_FUTURES: 1,
    RWA_MARKET: 2,
    CRYPTO_FUTURES: 3,
}

const HeaderComponents = React.memo(
    ({ onSortChange, activeIndex = 0, favorite = false, hideRwaForRegion = false }) => {
        const headerTabs = favorite
            ? hideRwaForRegion
                ? [
                      {
                          label: t('market_category_crypto_futures'),
                          value: FAVORITE_CO_TYPE.CRYPTO_FUTURES,
                          activeIndex: 0,
                      },
                  ]
                : [
                      {
                          label: t('market_category_rwa'),
                          value: FAVORITE_CO_TYPE.RWA_MARKET,
                          activeIndex: 0,
                      },
                      {
                          label: 'RWA ' + t('trade_chart_function_filter_options_futures'),
                          value: FAVORITE_CO_TYPE.RWA_FUTURES,
                          activeIndex: 1,
                      },
                      {
                          label: t('market_category_crypto_futures'),
                          value: FAVORITE_CO_TYPE.CRYPTO_FUTURES,
                          activeIndex: 2,
                      },
                  ]
            : [
                  {
                      label: t('commonall_column_tab_all'),
                      value: {},
                      activeIndex: 0,
                  },
                  {
                      label: t('chart_tooltip_triggerprice_lastprice'),
                      value: { rank: 'desc', sortedBy: 'newest' },
                      activeIndex: 1,
                  },
                  {
                      label: t('stonks_top_gainers'),
                      value: { rank: 'desc', sortedBy: 'upDownsScope' },
                      activeIndex: 2,
                  },
                  {
                      label: t('stonks_top_losers'),
                      value: { rank: 'asc', sortedBy: 'upDownsScope' },
                      activeIndex: 3,
                  },
              ]

        const handleSort = (tab) => {
            onSortChange?.(tab.value, tab.activeIndex)
        }

        return (
            <View className="w-full ">
                <View className="flex-row">
                    {headerTabs.map((item, index) => (
                        <Pressable
                            key={item.label}
                            style={{
                                paddingHorizontal: scale(10),
                                paddingVertical: verticalScale(10),
                                paddingLeft: index === 0 ? 0 : scale(10),
                            }}
                            hitSlop={styles.tabHitSlop}
                            onPress={() => handleSort(item)}
                        >
                            <AlignAndroidText
                                fontWeight="medium"
                                className={`text-[${activeIndex === item.activeIndex ? '--color-text' : '--color-text-subtle'}] text-[14px]`}
                            >
                                {item.label}
                            </AlignAndroidText>
                        </Pressable>
                    ))}
                </View>
                <View style={styles.rowBottomSpace}>
                    <View className="flex-row items-center justify-between">
                        <Text
                            className="text-[--color-text-subtle] font-[400]"
                            style={proportStyles.fs12}
                        >
                            {t('swaptrade_market_item_name')}
                        </Text>
                        <Text
                            className="text-[--color-text-subtle] font-[400]"
                            style={proportStyles.fs12}
                        >
                            {t('swaptrade_market_price_24hchange')}
                        </Text>
                    </View>
                </View>
            </View>
        )
    },
)

const styles = {
    tabHitSlop: {
        top: verticalScale(20),
        bottom: verticalScale(20),
        left: scale(10),
        right: scale(10),
    },
    rowBottomSpace: {
        // paddingBottom: verticalScale(10),
    },
}

export default HeaderComponents
