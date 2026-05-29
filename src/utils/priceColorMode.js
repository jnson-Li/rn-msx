export const PRICE_COLOR_MODE_STORAGE_KEY = 'price_color_mode_config'

export const PRICE_COLOR_MODES = [
    {
        id: 1,
        labelKey: 'account_asset_price_color_brand',
        fallbackLabel: '品牌色',
        colors: {
            light: {
                upColor: '#00C805',
                downColor: '#FF5000',
            },
            dark: {
                upColor: '#00C805',
                downColor: '#FF5000',
            },
        },
    },
    {
        id: 2,
        labelKey: 'account_asset_price_color_classic',
        fallbackLabel: '经典色',
        colors: {
            light: {
                upColor: '#3B8356',
                downColor: '#BE3437',
            },
            dark: {
                upColor: '#27AD75',
                downColor: '#F0616D',
            },
        },
    },
    {
        id: 3,
        labelKey: 'account_asset_price_color_mainstream',
        fallbackLabel: '主流色',
        colors: {
            light: {
                upColor: '#28A473',
                downColor: '#F63C55',
            },
            dark: {
                upColor: '#2EBD85',
                downColor: '#F6465D',
            },
        },
    },
]

export const DEFAULT_PRICE_COLOR_MODE = PRICE_COLOR_MODES[0]

const normalizeTheme = (theme) => (theme === 'dark' ? 'dark' : 'light')

export const getPriceColorModeConfig = (mode, theme = 'light') => {
    const normalizedMode = Number(mode)
    const baseConfig =
        PRICE_COLOR_MODES.find((item) => item.id === normalizedMode) || DEFAULT_PRICE_COLOR_MODE
    const colors = baseConfig.colors[normalizeTheme(theme)]

    return {
        ...baseConfig,
        upColor: colors.upColor,
        downColor: colors.downColor,
    }
}
