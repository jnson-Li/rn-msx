import VerifyMethodPasswordGaIcon from '@/assets/icon/forgot-password/VerifyMethodPasswordGaIcon'
import VerifyMethodPasswordPasskeyIcon from '@/assets/icon/forgot-password/VerifyMethodPasswordPasskeyIcon'
import VerifyMethodGaPasskeyIcon from '@/assets/icon/forgot-password/VerifyMethodGaPasskeyIcon'

export const VerifyMethod = {
    PASSWORD_GA: 'password_ga',
    PASSWORD_PASSKEY: 'password_passkey',
    GA_PASSKEY: 'ga_passkey',
}

/**
 * 暂时只开放账户密码+身份验证器（valid_type=1）。
 * method 2/3 与 Passkey 暂不对接；恢复其它方式与切换入口时改回 true，并补齐 verify 的 valid_type。
 */
export const ENABLE_VERIFY_METHOD_SWITCH = false

export const VERIFY_METHOD_OPTIONS = [
    {
        id: VerifyMethod.PASSWORD_GA,
        titleKey: 'unable_login_method_password_ga',
        Icon: VerifyMethodPasswordGaIcon,
    },
    {
        id: VerifyMethod.PASSWORD_PASSKEY,
        titleKey: 'unable_login_method_password_passkey',
        Icon: VerifyMethodPasswordPasskeyIcon,
    },
    {
        id: VerifyMethod.GA_PASSKEY,
        titleKey: 'unable_login_method_ga_passkey',
        Icon: VerifyMethodGaPasskeyIcon,
    },
]

export const VISIBLE_VERIFY_METHOD_OPTIONS = ENABLE_VERIFY_METHOD_SWITCH
    ? VERIFY_METHOD_OPTIONS
    : VERIFY_METHOD_OPTIONS.filter((option) => option.id === VerifyMethod.PASSWORD_GA)
