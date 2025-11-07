import service from '@/api/request.js'
export const assetSnapshot = (data = 7) => {
  return service({
    url: `api/v1/stock_wallet/total_asset?days=${data}`,
    method: 'get',
  })
}