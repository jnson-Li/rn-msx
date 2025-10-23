export const dateTimeFormatter: Record<IPeriod, string> = {
    time: 'MM-dd HH:mm',
    '1m': 'MM-dd HH:mm',
    '5m': 'MM-dd HH:mm',
    '15m': 'MM-dd HH:mm',
    '30m': 'MM-dd HH:mm',
    '1h': 'MM:dd HH:mm',
    '2h': 'MM:dd HH:mm',
    '1d': 'yyyy-MM-dd',
    '1W': 'yyyy-MM-dd',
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
    | '2h'
    | '1d'
    | '1W'
    | '1mo'
    | '1y'
