import SuccessIcon from '@/assets/icon/ipo/SuccessIcon_v1'
import ErrorIcon from '@/assets/icon/ipo/ErrorIcon_v1'
import { jsTheme } from '@/theme/jstheme'

/** 申购详情状态：1-认购成功 2-未中签 */
export const SUBSCRIBE_DETAIL_STATUS = {
    SUCCESS: 1,
    NOT_ALLOTTED: 2,
}

export function getSubscribeDetailStatusInfo(status, theme, t) {
    const palette = jsTheme[theme]
    const normalized = Number(status)

    switch (normalized) {
        case SUBSCRIBE_DETAIL_STATUS.SUCCESS:
            return {
                Icon: SuccessIcon,
                color: palette.colorTextSuccess ?? '#2EAF70',
                text: t('ipo_subscribe_detail_success'),
            }
        case SUBSCRIBE_DETAIL_STATUS.NOT_ALLOTTED:
        default:
            return {
                Icon: ErrorIcon,
                color: palette.colorTextError ?? '#F53F3F',
                text: t('ipo_subscribe_detail_not_allotted'),
            }
    }
}

export function resolveSubscribeDetailStatus(record) {
    return record?.currentStatus ?? record?.status ?? SUBSCRIBE_DETAIL_STATUS.NOT_ALLOTTED
}
