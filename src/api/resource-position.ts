import service from '@/api/request.js'

/**
 * 站内资源位配置接口。
 *
 * 接口路径与参数取自后端《MSX APP Resource Position - Logic & API Specification》。
 * 文档里还提了一个合并版 GET /api/v1/resource/list，后端确认后可以把下面两个调用合成一个，
 * features/resource-position/services/resourceRepository.ts 只依赖返回的 popupList / floatingList，
 * 换接口不影响上层逻辑。
 */

export interface ResourceListRequest {
    /** home | trade | market | assets */
    page: string
}

/** 客户端标识：1-Web，2-App */
const CLIENT_PLATFORM_APP = 2

/**
 * 列表接口不按页面过滤，一次下发全量，由 App 端按 page 字段自行筛选。
 * page 参数保留在签名里只是为了缓存分片，不会发给后端。
 */
export const getPopupResourceList = (_params: ResourceListRequest) => {
    return service({
        url: '/api/v1/admin/resource-placement/client/popups',
        method: 'get',
        params: { platform: CLIENT_PLATFORM_APP },
    })
}

export const getFloatingResourceList = (_params: ResourceListRequest) => {
    return service({
        url: '/api/v1/admin/resource-placement/client/floating-windows',
        method: 'get',
        params: { platform: CLIENT_PLATFORM_APP },
    })
}

/**
 * MRD 3.5：登录用户展示后回报，用于「每 N 分钟」/「每用户一次」的频控。
 *
 * popup_id 后端是 int64，传字符串会被 Go 直接拒掉：
 *   code 2001 "json: cannot unmarshal string into Go struct field
 *   PopupDisplayRecordReq.popup_id of type int64"
 * 而规范化后的 id 是字符串（要拿来当 Record 的 key，见 utils/normalizeResource），
 * 所以这里必须转回数字再发。
 */
export const reportPopupShown = (popupId: string | number) => {
    const trimmed = String(popupId ?? '').trim()
    const numericId = Number(trimmed)

    // 空串 Number() 会得到 0，得单独挡掉，否则会给后端记一条 popup_id=0
    if (!trimmed || !Number.isFinite(numericId)) {
        return Promise.reject(new Error(`popup_id 不是合法数字：${String(popupId)}`))
    }

    return service({
        url: '/api/v1/admin/resource-placement/client/popups/record',
        method: 'post',
        data: { popup_id: numericId },
    })
}
