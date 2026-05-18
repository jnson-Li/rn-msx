export const buildGeetestParams = (validateResult) => {
    if (!validateResult) return {}

    const params = {
        lot_number: validateResult.lot_number,
        captcha_output: validateResult.captcha_output,
        pass_token: validateResult.pass_token,
        gen_time: validateResult.gen_time,
    }

    return Object.fromEntries(
        Object.entries(params).filter(([, value]) => value != null && value !== ''),
    )
}
