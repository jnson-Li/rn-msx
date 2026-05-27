export const PRICE_COLOR_MODE_STORAGE_KEY = 'price_color_mode_config'

export const PRICE_COLOR_MODES = [
    {
        id: 1,
        labelKey: 'account_asset_price_color_brand',
        fallbackLabel: '品牌色',
        upColor: '#00C805',
        downColor: '#00C805',
    },
    {
        id: 2,
        labelKey: 'account_asset_price_color_classic',
        fallbackLabel: '经典色',
        upColor: '#3B8356',
        downColor: '#BE3437',
    },
    {
        id: 3,
        labelKey: 'account_asset_price_color_mainstream',
        fallbackLabel: '主流色',
        upColor: '#28A473',
        downColor: '#F63C55',
    },
]

export const DEFAULT_PRICE_COLOR_MODE = PRICE_COLOR_MODES[0]

export const getPriceColorModeConfig = (mode) => {
    const normalizedMode = Number(mode)
    return PRICE_COLOR_MODES.find((item) => item.id === normalizedMode) || DEFAULT_PRICE_COLOR_MODE
}
