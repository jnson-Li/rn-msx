export const CARD_SOURCE_TYPE = {
    ACTIVITY: 3,
    AIRDROP: 4,
}

const CARD_SOURCE_LABEL_KEY = {
    [CARD_SOURCE_TYPE.ACTIVITY]: 'card_center_source_activity',
    [CARD_SOURCE_TYPE.AIRDROP]: 'card_center_source_airdrop',
}

export const resolveSourceLabel = (item, t) => {
    const sourceType = Number(item?.sourceType)
    const labelKey = CARD_SOURCE_LABEL_KEY[sourceType]
    if (labelKey) return t(labelKey)
    return item?.sourceName || '--'
}
