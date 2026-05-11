export const dateTimeFormatter: Record<IPeriod, string> = {
    time: 'MM-dd HH:mm',
    '1m': 'MM-dd HH:mm',
    '5m': 'MM-dd HH:mm',
    '15m': 'MM-dd HH:mm',
    '30m': 'MM-dd HH:mm',
    '1h': 'MM-dd HH:mm',
    '4h': 'MM-dd HH:mm',
    '1d': 'yyyy-MM-dd',
    '1w': 'yyyy-MM-dd',
    '1mo': 'yyyy-MM',
    '1y': 'yyyy',
}
export type IPeriod =
    | 'time'
    | '1m'
    | '5m'
    | '15m'
    | '30m'
    | '1h'
    | '4h'
    | '1d'
    | '1w'
    | '1mo'
    | '1y'

export interface KLinePeriodOption {
    period: IPeriod
    labelKey: string
}

export const KLINE_PERIOD_OPTIONS: KLinePeriodOption[] = [
    { period: 'time', labelKey: 'kline_period_time' },
    { period: '1m', labelKey: 'kline_period_1min' },
    { period: '5m', labelKey: 'kline_period_5min' },
    { period: '15m', labelKey: 'kline_period_15min' },
    { period: '30m', labelKey: 'kline_period_30min' },
    { period: '1h', labelKey: 'kline_period_1h' },
    { period: '4h', labelKey: 'kline_period_4h' },
    { period: '1d', labelKey: 'kline_period_1day' },
    { period: '1w', labelKey: 'kline_period_1week' },
    // { period: '1mo', labelKey: 'kline_period_1mon' },
    // { period: '1y', labelKey: 'kline_period_1year' },
]
