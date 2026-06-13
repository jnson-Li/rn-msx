import { CARD_TYPE } from '../hooks/useCardCouponList'

const CARD_TYPE_LABEL_KEY = {
    [CARD_TYPE.SPOT_FEE]: 'card_center_type_spot_fee',
    [CARD_TYPE.CONTRACT_FEE]: 'card_center_type_contract_fee',
    [CARD_TYPE.CONTRACT_TRIAL]: 'card_center_type_contract_trial',
}

export const resolveCardTypeLabel = (item, t) => {
    const trialFundType = Number(item?.trialFundType)
    if (trialFundType === 1) return t('card_center_type_contract_trial')
    if (trialFundType === 2) return t('card_center_type_contract_trial_agent')

    const labelKey = CARD_TYPE_LABEL_KEY[item?.cardType]
    return labelKey ? t(labelKey) : '--'
}
