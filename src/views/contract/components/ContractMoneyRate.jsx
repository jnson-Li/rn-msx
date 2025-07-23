import React, { useState, useEffect } from 'react'
import { View } from 'react-native'
import SettingRow from '@/components/SettingRow'
import { getUserFundingRateRecords } from '@/api/contract'
import { formatTimestamp } from '@/utils/utils.js'
import { useTranslation } from 'react-i18next'
export default function ContractMoneyRate() {
    const [moneyRate, setMoneyRate] = useState([])
    const { t } = useTranslation()
    const refreshMoneyRate = () => {
        getUserFundingRateRecords({
            coType: 1,
            PageIndex: 1,
            PageSize: 10000,
        }).then((res) => {
            setMoneyRate(res.data.list)
        })
    }

    useEffect(() => {
        refreshMoneyRate()
    }, [])
    return (
        <View>
            {moneyRate?.length > 0 &&
                moneyRate.map((item, index) => {
                    return (
                        <View
                            key={item.settleTime}
                            className="bg-[--color-background-primary50] p-[12px] rounded-[16px] mt-[12px]"
                        >
                            <SettingRow
                                leftContent={{
                                    value: 'USD',
                                    color: 'black',
                                    size: 'lg',
                                }}
                                rightContent={{
                                    value: formatTimestamp(item.settleTime, 'YYYY-MM-DD HH:mm:ss'),
                                    size: 'sm',
                                    color: 'grey',
                                }}
                                className="py-2"
                            />
                            <SettingRow
                                leftContent={{
                                    value: t('trade_chart_function_filter_options_futures'),
                                    color: 'weak',
                                }}
                                rightContent={{
                                    value: item.settleCoin + '.M-' + item.symbol,
                                    size: 'sm',
                                    weight: 'bold',
                                }}
                                className="py-2"
                            />
                            <SettingRow
                                leftContent={{
                                    value: t('stonks_total_amount'),
                                    color: 'weak',
                                }}
                                rightContent={{
                                    value: item.fundAmt > 0 ? '+' + item.fundAmt : item.fundAmt,
                                    size: 'sm',
                                    weight: 'bold',
                                    color: Number(item.fundAmt) > 0 ? 'green' : 'red',
                                }}
                                className="py-1"
                            />
                        </View>
                    )
                })}
        </View>
    )
}
