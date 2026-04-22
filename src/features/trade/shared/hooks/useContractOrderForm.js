import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

export function useContractOrderForm({ bestPrice = '26.15' } = {}) {
    const { t } = useTranslation()
    const [orderType, setOrderType] = useState('market')
    const [price, setPrice] = useState('')
    const [quantity, setQuantity] = useState('')
    const [quantityUnit, setQuantityUnit] = useState('USDT')
    const [amountPercent, setAmountPercent] = useState(0)

    const orderTypeOptions = useMemo(
        () => [
            {
                value: 'limit',
                label: t('stonks_limit_order'),
                description: t('rwa_limit_order_desc'),
            },
            {
                value: 'market',
                label: t('stonks_market_order'),
                description: t('rwa_market_order_desc'),
            },
        ],
        [t],
    )

    const handleBestPricePress = useCallback(() => {
        setPrice(bestPrice)
    }, [bestPrice])

    const handleSliderStageChange = useCallback((stage) => {
        setAmountPercent(stage * 25)
    }, [])

    return {
        orderType,
        setOrderType,
        price,
        setPrice,
        quantity,
        setQuantity,
        quantityUnit,
        setQuantityUnit,
        amountPercent,
        setAmountPercent,
        orderTypeOptions,
        handleBestPricePress,
        handleSliderStageChange,
    }
}
