export const VerifyMethod = {
    PASSWORD_GA: 'password_ga',
    PASSWORD_PASSKEY: 'password_passkey',
    GA_PASSKEY: 'ga_passkey',
}

export const VERIFY_METHOD_OPTIONS = [
    {
        id: VerifyMethod.PASSWORD_GA,
        titleKey: 'unable_login_method_password_ga',
    },
    {
        id: VerifyMethod.PASSWORD_PASSKEY,
        titleKey: 'unable_login_method_password_passkey',
    },
    {
        id: VerifyMethod.GA_PASSKEY,
        titleKey: 'unable_login_method_ga_passkey',
    },
]
