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

/** MRD 3.5：登录用户展示后回报，用于 N 小时 / 每用户一次的频控 */
export const reportPopupShown = (popupId: string | number) => {
    return service({
        url: '/api/v1/admin/resource-placement/client/popups/record',
        method: 'post',
        data: { popup_id: popupId },
    })
}
