import { useMemo } from 'react'

export function useContractMarketMock(symbol) {
    return useMemo(() => {
        const isCrypto = String(symbol || '').includes('BTC') || String(symbol || '').includes('ETH')
        const latestPrice = isCrypto ? '67231.50' : '26.15'

        return {
            latestPrice,
            change: isCrypto ? '128.40' : '-0.0094',
            changePercent: isCrypto ? '1.20' : '-2.05',
            orderBook: {
                asks: isCrypto
                    ? [
                          ['67235.10', '0.041'],
                          ['67234.80', '0.018'],
                          ['67233.90', '0.056'],
                          ['67232.40', '0.022'],
                          ['67231.80', '0.034'],
                      ]
                    : [
                          ['26.15', '0.0012'],
                          ['26.15', '0.0012'],
                          ['26.15', '0.0012'],
                          ['26.15', '0.0012'],
                          ['26.15', '0.0012'],
                      ],
                bids: isCrypto
                    ? [
                          ['67230.90', '0.027'],
                          ['67230.10', '0.063'],
                          ['67229.50', '0.018'],
                          ['67228.70', '0.044'],
                          ['67227.90', '0.031'],
                      ]
                    : [
                          ['29.07', '1.2312'],
                          ['29.07', '1.2312'],
                          ['29.07', '1.2312'],
                          ['29.07', '1.2312'],
                          ['29.07', '1.2312'],
                      ],
                midPrice: latestPrice,
                midPriceSub: latestPrice,
            },
        }
    }, [symbol])
}
