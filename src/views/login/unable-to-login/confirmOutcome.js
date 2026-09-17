/** Distributor / xcard accounts blocked from self-serve email change. */
export const DISTRIBUTOR_ERROR_CODE = 4114

/** Email changed within 24h — cannot self-serve change again yet. */
export const EMAIL_CHANGE_COOLDOWN_ERROR_CODE = 4116

/** Backend method value for 账户密码+身份验证器 (only method enabled this release). */
export const PASSWORD_GA_METHOD_VALUE = 1

export const ConfirmOutcome = {
    PROCEED: 'proceed',
    NO_GA_OR_PASSKEY: 'no_ga_or_passkey',
    DISTRIBUTOR: 'distributor',
    COOLDOWN: 'cooldown',
    ERROR: 'error',
}

export const hasPasswordGaMethod = (methods) => {
    if (!Array.isArray(methods) || methods.length === 0) return false
    return methods.some((item) => Number(item?.value) === PASSWORD_GA_METHOD_VALUE)
}

/**
 * Map can-change response → ConfirmOutcome + payload for the page.
 * Order: 4114 distributor → 4116 24h cooldown → other errors → no method 1 → proceed.
 * Does not use canChange / remainingSeconds / nextAvailableAt.
 * @param {{ data?: object, extra?: { code?: number, msg?: string } }} response
 */
export const mapCanChangeResponse = (response) => {
    const code = response?.extra?.code
    const data = response?.data || {}
    const msg = response?.extra?.msg || ''

    if (code === DISTRIBUTOR_ERROR_CODE) {
        return { outcome: ConfirmOutcome.DISTRIBUTOR, data, msg }
    }

    if (code === EMAIL_CHANGE_COOLDOWN_ERROR_CODE) {
        return { outcome: ConfirmOutcome.COOLDOWN, data, msg }
    }

    if (code !== 0 && code !== undefined) {
        return { outcome: ConfirmOutcome.ERROR, data, msg }
    }

    if (!hasPasswordGaMethod(data.methods)) {
        return { outcome: ConfirmOutcome.NO_GA_OR_PASSKEY, data, msg }
    }

    return { outcome: ConfirmOutcome.PROCEED, data, msg }
}
