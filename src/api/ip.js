// 限制ip用户
// [REGION-RWA-FILTER] 回退：若不再拉地区，可删本文件或保留给其它「按 IP」能力使用

import service from '@/api/request.js'
// 屏蔽ip
export const location = (data) => {
    return service({
        url: `/api/v1/xcard/user/v2/location`,
        method: 'post',
        data,
    })
}
