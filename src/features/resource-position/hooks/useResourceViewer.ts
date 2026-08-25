import { useMemo } from 'react'
import { useSelector } from 'react-redux'

import type { ResourceViewer } from '../types'

interface UserSliceShape {
    user: {
        isLoggedIn: boolean
        userInfo?: { kyc?: boolean }
    }
}

/**
 * 人群定向判定所需的当前用户信息。
 *
 * 只取 App 真的拿得到的两项。持卡状态（Xcard / 非 Xcard）原生侧没有任何来源 ——
 * Xcard 整块跑在 webview 里，api/xcard.js 的接口原生代码一次都没调过 ——
 * 入金历史和「注册多久算新用户」同理，这几项只能由后端过滤。
 */
export const useResourceViewer = (): ResourceViewer => {
    const isLoggedIn = useSelector((state: UserSliceShape) => state.user.isLoggedIn)
    const kyc = useSelector((state: UserSliceShape) => state.user.userInfo?.kyc)

    return useMemo(
        () => ({
            isLoggedIn: !!isLoggedIn,
            kycVerified: !!isLoggedIn && kyc === true,
        }),
        [isLoggedIn, kyc],
    )
}

export default useResourceViewer
