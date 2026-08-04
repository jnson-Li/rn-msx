/**
 * profile.opening_whitelist → 是否开盘白名单用户。
 * 未登录 / 无字段按普通用户。
 */
export function isOpeningWhitelistValue(value) {
    return value === true || value === 1 || value === '1'
}

export function selectIsOpeningWhitelist(state) {
    const userInfo = state?.user?.userInfo
    const raw = userInfo?.opening_whitelist ?? userInfo?.openingWhitelist
    return isOpeningWhitelistValue(raw)
}

export default selectIsOpeningWhitelist
