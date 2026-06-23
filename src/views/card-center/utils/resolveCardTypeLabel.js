import { CARD_TYPE } from '../hooks/useCardCouponList'
import { getCurrentLang, resolveLocalizedContent } from './resolveLocalizedContent'

const CARD_TYPE_LABEL_KEY = {
    [CARD_TYPE.SPOT_FEE]: 'card_center_type_spot_fee',
    [CARD_TYPE.CONTRACT_FEE]: 'card_center_type_contract_fee',
    [CARD_TYPE.CONTRACT_TRIAL]: 'card_center_type_contract_trial',
}

const resolveFallbackLabelKey = (item) => {
    const trialFundType = Number(item?.trialFundType)
    if (trialFundType === 1) return 'card_center_type_contract_trial'
    if (trialFundType === 2) return 'card_center_type_contract_trial_agent'

    return CARD_TYPE_LABEL_KEY[item?.cardType] ?? null
}

export const resolveCardTypeLabel = (item, t) => {
    const displayTitle = resolveLocalizedContent(item?.displayTitleLangs, getCurrentLang())
    if (displayTitle) return displayTitle

    const labelKey = resolveFallbackLabelKey(item)
    return labelKey ? t(labelKey) : '--'
}
