import DeviceInfo from 'react-native-device-info'

// 无稳定 GMS 的国产手机品牌：直接判定为不支持通行密钥。
// 华为/荣耀完全无 GMS；小米/OPPO/vivo 等国行 ROM 通常无内置 GMS 或不可用，
// 即使侧载 GMS 也常因未认证/无法连通 Google 而失败，故按品牌整体拦截。
const BLOCKED_BRANDS = [
    'huawei',
    'honor',
    'xiaomi',
    'redmi',
    'poco',
    'oppo',
    'realme',
    'oneplus',
    'vivo',
    'iqoo',
    'meizu',
]

/**
 * 判断当前 Android 设备是否支持通行密钥（在进入创建/登录流程前调用）。
 *
 * 规则（自上而下）：
 * 1. 国产（无稳定 GMS）品牌 → 一律不支持；
 * 2. 三星 → 支持（自带 Samsung Pass，无需 GMS）；
 * 3. 其余设备 → 回退到 GMS 可用性检查。
 *
 * 仅使用已链接的 react-native-device-info（getBrand/getManufacturer/hasGms），
 * 属纯 JS 逻辑，无需重新构建。
 *
 * @returns {Promise<boolean>}
 */
export async function isAndroidPasskeySupported() {
    try {
        const brand = (DeviceInfo.getBrand() || '').toLowerCase()
        const manufacturer = (DeviceInfo.getManufacturerSync?.() || '').toLowerCase()
        const identity = `${brand} ${manufacturer}`

        if (BLOCKED_BRANDS.some((b) => identity.includes(b))) return false
        if (identity.includes('samsung')) return true
        return await DeviceInfo.hasGms()
    } catch {
        return false
    }
}

/**
 * 判断 react-native-passkeys 抛出的错误是否为用户主动取消系统弹窗
 * （iOS 叉掉 Face ID、Android 取消指纹/凭证选择）。
 * 取消属于正常操作，调用方应停留在当前页，不提示、不跳转。
 *
 * 两端错误形态不同：
 * - iOS：UserCancelledException → error.code === 'ERR_USER_CANCELLED'
 * - Android：promise.reject('Passkey Create'|'Passkey Get', 'UserCancelled') → error.message === 'UserCancelled'
 *
 * @returns {boolean}
 */
export function isPasskeyUserCancelled(error) {
    return error?.code === 'ERR_USER_CANCELLED' || error?.message === 'UserCancelled'
}
