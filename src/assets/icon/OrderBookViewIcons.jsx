import React from 'react'
import { Rect, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

const useOrderBookViewTheme = () => {
    const { theme, priceColorConfig } = useSelector((state) => state.user)
    const isDark = theme === 'dark'

    return {
        backgroundFill: isDark ? '#FFFFFF' : '#F2F2F2',
        backgroundFillOpacity: isDark ? 0.08 : 1,
        lineFill: isDark ? '#FFFFFF' : '#D9D9D9',
        lineFillOpacity: isDark ? 0.16 : 1,
        downFill: priceColorConfig?.downColor || '#FF5000',
        upFill: priceColorConfig?.upColor || '#00C805',
    }
}

const OrderBookViewBothIcon = ({ size = 24 }) => {
    const { backgroundFill, backgroundFillOpacity, lineFill, lineFillOpacity, downFill, upFill } =
        useOrderBookViewTheme()

    return (
        <Svg
            xmlns="http://www.w3.org/2000/svg"
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
        >
            <Rect width="24" height="24" rx="4" fillOpacity={backgroundFillOpacity} />
            <Rect x="4" y="4" width="4.57143" height="6.85714" fill={downFill} />
            <Rect x="4" y="13.1445" width="4.57143" height="6.85714" fill={upFill} />
            <Rect
                x="10.8572"
                y="4"
                width="9.14286"
                height="3.77143"
                fill={lineFill}
                fillOpacity={lineFillOpacity}
            />
            <Rect
                x="10.8574"
                y="10.1719"
                width="9.14286"
                height="3.77143"
                fill={lineFill}
                fillOpacity={lineFillOpacity}
            />
            <Rect
                x="20.0002"
                y="20"
                width="9.14286"
                height="3.77143"
                transform="rotate(-180 20.0002 20)"
                fill={lineFill}
                fillOpacity={lineFillOpacity}
            />
        </Svg>
    )
}

const OrderBookViewSellIcon = ({ size = 24 }) => {
    const { backgroundFill, backgroundFillOpacity, lineFill, lineFillOpacity, downFill } =
        useOrderBookViewTheme()

    return (
        <Svg
            xmlns="http://www.w3.org/2000/svg"
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
        >
            <Rect width="24" height="24" rx="4" fillOpacity={backgroundFillOpacity} />
            <Rect x="4" y="4" width="4.57143" height="16" fill={downFill} />
            <Rect
                x="10.8572"
                y="4"
                width="9.14286"
                height="3.77143"
                fill={lineFill}
                fillOpacity={lineFillOpacity}
            />
            <Rect
                x="10.8574"
                y="10.1719"
                width="9.14286"
                height="3.77143"
                fill={lineFill}
                fillOpacity={lineFillOpacity}
            />
            <Rect
                x="20.0002"
                y="20"
                width="9.14286"
                height="3.77143"
                transform="rotate(-180 20.0002 20)"
                fill={lineFill}
                fillOpacity={lineFillOpacity}
            />
        </Svg>
    )
}

const OrderBookViewBuyIcon = ({ size = 24 }) => {
    const { backgroundFill, backgroundFillOpacity, lineFill, lineFillOpacity, upFill } =
        useOrderBookViewTheme()

    return (
        <Svg
            xmlns="http://www.w3.org/2000/svg"
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
        >
            <Rect width="24" height="24" rx="4" fillOpacity={backgroundFillOpacity} />
            <Rect x="4" y="4" width="4.57143" height="16" fill={upFill} />
            <Rect
                x="10.8569"
                y="4"
                width="9.14286"
                height="3.77143"
                fill={lineFill}
                fillOpacity={lineFillOpacity}
            />
            <Rect
                x="10.8572"
                y="10.1719"
                width="9.14286"
                height="3.77143"
                fill={lineFill}
                fillOpacity={lineFillOpacity}
            />
            <Rect
                x="20"
                y="20"
                width="9.14286"
                height="3.77143"
                transform="rotate(-180 20 20)"
                fill={lineFill}
                fillOpacity={lineFillOpacity}
            />
        </Svg>
    )
}

export { OrderBookViewBothIcon, OrderBookViewSellIcon, OrderBookViewBuyIcon }
export default OrderBookViewBothIcon
