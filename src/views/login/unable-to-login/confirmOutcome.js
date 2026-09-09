/**
 * TODO(api): 对接账户确认「下一步」真实接口后，在 mapConfirmResponse 内映射字段。
 * 预期需能区分至少：可自助验证 / 未绑 GA 且未绑 Passkey / 分销系统用户。
 */
export const ConfirmOutcome = {
    PROCEED: 'proceed',
    NO_GA_OR_PASSKEY: 'no_ga_or_passkey',
    DISTRIBUTOR: 'distributor',
}

/**
 * Map server response → ConfirmOutcome.
 * Replace body when real API contract is available.
 */
export const mapConfirmResponse = (response) => {
    // TODO(api): map real fields, e.g. response?.data?.is_distributor / has_2fa / has_passkey
    const code = response?.extra?.code
    if (code !== 0 && code !== undefined) {
        const flag = response?.data?.block_reason || response?.extra?.block_reason
        if (flag === 'distributor' || flag === ConfirmOutcome.DISTRIBUTOR) {
            return ConfirmOutcome.DISTRIBUTOR
        }
        if (flag === 'no_ga_or_passkey' || flag === ConfirmOutcome.NO_GA_OR_PASSKEY) {
            return ConfirmOutcome.NO_GA_OR_PASSKEY
        }
    }

    const data = response?.data || {}
    if (data.is_distributor || data.user_type === 'agent' || data.user_type === 'distributor') {
        return ConfirmOutcome.DISTRIBUTOR
    }
    if (data.has_2fa === false && data.has_passkey === false) {
        return ConfirmOutcome.NO_GA_OR_PASSKEY
    }

    return ConfirmOutcome.PROCEED
}
