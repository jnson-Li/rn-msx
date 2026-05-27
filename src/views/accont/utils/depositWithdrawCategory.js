export const EMAIL_RECHARGE_CATEGORIES = [10, 12]

export const MSX_TRANSFER_CATEGORIES = [10, 12, 13]

export const MSX_WITHDRAW_DETAIL_CATEGORIES = [10, 13]

export const isEmailRechargeCategory = (category) => {
    const value = Number(category)
    return EMAIL_RECHARGE_CATEGORIES.includes(value)
}

export const isMsxRechargeDetailCategory = (category) => {
    const value = Number(category)
    return EMAIL_RECHARGE_CATEGORIES.includes(value)
}

export const isMsxWithdrawDetailCategory = (category) => {
    const value = Number(category)
    return MSX_WITHDRAW_DETAIL_CATEGORIES.includes(value)
}

export const formatDetailValue = (value) => (value != null && value !== '' ? value : '--')

export const getRechargeCategoryLabel = (category, t) => {
    const value = Number(category)
    switch (value) {
        case 2:
            return t('recharge_category_on_chain_deposit')
        case 3:
            return t('recharge_category_on_chain_withdraw')
        default:
            if (MSX_TRANSFER_CATEGORIES.includes(value)) {
                return t('recharge_category_msx_transfer')
            }
            return '--'
    }
}
