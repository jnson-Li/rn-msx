import service from '@/api/request.js'
export const assetSnapshot = (days = 7) => {
  return service({
    url: `/api/v1/stock_wallet/total_asset?days=${days}`,
    method: 'get',
  })
}