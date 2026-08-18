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

export const getPopupResourceList = (params: ResourceListRequest) => {
    return service({
        url: '/api/v1/resource/popup/list',
        method: 'get',
        params,
    })
}

export const getFloatingResourceList = (params: ResourceListRequest) => {
    return service({
        url: '/api/v1/resource/floating/list',
        method: 'get',
        params,
    })
}
