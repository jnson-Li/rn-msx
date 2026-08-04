import SuccessIcon from '@/assets/icon/ipo/SuccessIcon_v1'
import PenddingIcon from '@/assets/icon/ipo/PenddingIcon'
import ErrorIcon from '@/assets/icon/ipo/ErrorIcon_v1'
import { jsTheme } from '@/theme/jstheme'

/** 赎回详情状态：1-处理中 2-赎回成功 3-到账成功 4-赎回失败 */
export const REDEEM_DETAIL_STATUS = {
    PROCESSING: 1,
    REDEEM_SUCCESS: 2,
    ARRIVAL_SUCCESS: 3,
    FAILED: 4,
}

export function getRedeemDetailStatusInfo(status, theme, t) {
    const palette = jsTheme[theme]
    const normalized = Number(status)

    switch (normalized) {
        case REDEEM_DETAIL_STATUS.REDEEM_SUCCESS:
            return {
                Icon: SuccessIcon,
                color: palette.colorTextSuccess ?? '#2EAF70',
                text: t('ipo_redeem_detail_success'),
            }
        case REDEEM_DETAIL_STATUS.ARRIVAL_SUCCESS:
            return {
                Icon: SuccessIcon,
                color: palette.colorTextSuccess ?? '#2EAF70',
                text: t('ipo_redeem_detail_arrival_success'),
            }
        case REDEEM_DETAIL_STATUS.FAILED:
            return {
                Icon: ErrorIcon,
                color: palette.colorTextError ?? '#F53F3F',
                text: t('ipo_redeem_detail_failed'),
            }
        case REDEEM_DETAIL_STATUS.PROCESSING:
        default:
            return {
                Icon: PenddingIcon,
                color: palette.colorTextWarning ?? '#FEAE2B',
                text: t('processing'),
            }
    }
}
