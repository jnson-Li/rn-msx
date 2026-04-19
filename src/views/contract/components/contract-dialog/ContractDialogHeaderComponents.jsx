import React from 'react'
import { TouchableOpacity, View, Pressable } from 'react-native'
import SettingRow from '@/components/SettingRow'
import { t } from 'i18next'
import { scale, verticalScale } from '@/utils/size-matters'
import AppText from '@/components/AppText'

// 头部排序组件
const HeaderComponents = React.memo(
    ({ onSortChange, activeIndex = 0, favorite = false, hideRwaForRegion = false }) => {
        const header = favorite
            ? hideRwaForRegion
                ? [t('market_category_crypto_futures')]
                : [
                      'RWA ' + t('trade_chart_function_filter_options_futures'),
                      t('market_category_crypto_futures'),
                      t('market_category_rwa'),
                  ]
            : [
                  t('commonall_column_tab_all'),
                  t('chart_tooltip_triggerprice_lastprice'),
                  t('stonks_top_gainers'),
                  t('stonks_top_losers'),
              ]

        const getSortParams = (index) => {
            switch (index) {
                case 0:
                    return {}
                case 1:
                    return { rank: 'desc', sortedBy: 'newest' }
                case 2:
                    return { rank: 'desc', sortedBy: 'upDownsScope' }
                case 3:
                    return { rank: 'asc', sortedBy: 'upDownsScope' }
                default:
                    return {}
            }
        }

        const getFavoriteParams = (index) => {
            if (hideRwaForRegion) return 3
            // 1 RWA合约 2 RWA 3 币币合约
            switch (index) {
                case 0:
                    return 1
                case 1:
                    return 3
                case 2:
                    return 2
                default:
                    return 1
            }
        }

        const handleSort = (index) => {
            if (favorite) {
                onSortChange?.(getFavoriteParams(index), hideRwaForRegion ? 0 : index)
            } else {
                onSortChange?.(getSortParams(index), index)
            }
        }

        return (
            <View className="w-full ">
                <View className="flex-row">
                    {header.map((item, index) => (
                        <Pressable
                            key={index}
                            style={{
                                paddingHorizontal: scale(10),
                                paddingVertical: verticalScale(10),
                                paddingLeft: index === 0 && 0,
                            }}
                            hitSlop={styles.tabHitSlop}
                            onPress={() => handleSort(index)}
                        >
                            <AppText fontFamily="medium"
                                className={`text-[${activeIndex === index ? '--color-text' : '--color-text-subtle'}] text-[14px]`}
                            >
                                {item}
                            </AppText>
                        </Pressable>
                    ))}
                </View>
                <View style={styles.rowBottomSpace}>
                    <SettingRow
                        leftContent={{
                            value: '#' + t('swaptrade_market_item_name'),
                            size: 'sm',
                        }}
                        rightContent={{
                            value: t('swaptrade_market_price_24hchange'),
                            size: 'sm',
                        }}
                    />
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
        paddingBottom: verticalScale(10),
    },
}

export default HeaderComponents
