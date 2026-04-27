import { Alert } from 'react-native'
import { forceLogoutToLogin } from '@/utils/logout'

let globalToast = null
let tFunc = null
let tFuncReady = false
let lastToastMessage = ''
let lastToastTime = 0
let unauthorizedAlertVisible = false
const pendingTranslations = []
const TOAST_INTERVAL = 2000 // 2秒内不重复提示相同错误

export function setGlobalToast(toastInstance) {
    globalToast = toastInstance
}

export function setTFunction(t) {
    if (!t) return
    tFunc = t
    tFuncReady = true
    pendingTranslations.forEach(({ key, params, resolve }) => {
        resolve(tFunc(key, params))
    })
    pendingTranslations.length = 0
}

/**
 * 异步翻译函数，返回 Promise<string>
 */
export function translate(key, params) {
    return new Promise((resolve) => {
        if (tFuncReady && tFunc) {
            resolve(tFunc(key, params))
        } else {
            // tFunc 未就绪，入队等待
            pendingTranslations.push({ key, params, resolve })
        }
    })
}

const errorCodeMap = {
    1000: 'unknown_error',
    1001: 'system_error',
    1002: 'database_error',
    1003: 'cache_error',
    1004: 'network_error',
    1005: 'security_error',
    1006: 'too_many_requests',
    2000: 'request_format_error',
    2001: 'invalid_parameter',
    2002: 'request_expired',
    2003: 'signature_error',
    2004: 'request_processing',
    3000: 'object_not_exist',
    3001: 'object_already_exist',
    3002: 'object_status_error',
    3003: 'object_permission_error',
    3004: 'third_party_request_failed',
    3005: 'transaction_failed',
    3006: 'no_credit_or_insufficient_limit',
    3007: 'insufficient_base_currency_balance',
    4000: 'authentication_error',
    4001: 'authentication_expired',
    4002: 'authentication_invalid',
    4003: 'authentication_forbidden',
    4004: 'address_authentication_error',
    4100: 'login_failed',
    4101: 'account_not_exist',
    500: 'server_error',
    6000: 'insufficient_stock_balance',
    6001: 'invalid_stock_volume',
    6002: 'invalid_stock_price',
    6003: 'invalid_trade_type',
    6005: 'market_closed',
    6006: 'product_not_exist',
    6007: 'order_creation_failed',
    6008: 'invalid_order_amount',
    6009: 'order_cancelled_or_completed',
    6010: 'order_not_exist',
    6100: 'product_price_abnormal',
    6101: 'token_temporarily_unavailable',
    7000: 'missing_front_and_back_photo',
    7001: 'missing_handheld_photo',
    7002: 'not_submitted_authentication',
    7003: 'missing_document_type',
    7004: 'kyc_not_applied_or_failed',
    8001: 'insufficient_minimum_trade_volume',
    8002: 'close_position_failed',
    8003: 'insufficient_position_balance',
    8004: 'order_creation_failed',
    8005: 'stop_profit_loss_setting_failed',
    8006: 'stop_profit_loss_will_trigger_immediately',
    8007: 'insufficient_margin',
    8008: 'leverage_adjustment_failed',
    8009: 'margin_mode_switch_failed',
    8010: 'position_exists_cannot_switch_mode',
    8011: 'leverage_abnormal',
    8012: 'margin_mode_abnormal',
    8013: 'margin_increase_failed',
    8014: 'isolated_position_exists_cannot_lower_leverage',
    8015: 'insufficient_margin_to_reduce',
    8100: 'product_info_abnormal',
    9001: 'cross_chain_bridge_slippage_too_large',
    9002: 'cross_chain_min_amount_insufficient',
    9003: 'no_available_cross_chain_bridge',
}

function showToast(messageKey) {
    translate(messageKey)
        .then((message) => {
            const now = Date.now()
            if (message !== lastToastMessage || now - lastToastTime > TOAST_INTERVAL) {
                lastToastMessage = message
                lastToastTime = now

                if (globalToast) {
                    globalToast.show({
                        message,
                        type: 'error',
                        duration: 2000,
                    })
                }
            }
        })
        .catch((error) => {
            console.error('Toast显示失败:', error)
        })
}

function safeGetCode(error) {
    try {
        const code = typeof error?.code !== 'undefined' ? error.code : error?.response?.status
        return Number(code ?? -1)
    } catch {
        return -1
    }
}

function resolveMessageKey(error) {
    const code = safeGetCode(error)

    if (code === 401) {
        return error?.msg || error?.message || error?.data?.message || 'authentication_expired'
    }

    return error?.msg || error?.message || errorCodeMap[code] || 'business_error'
}

async function showUnauthorizedAlert(error) {
    if (unauthorizedAlertVisible) return

    unauthorizedAlertVisible = true

    const [title, message, confirmText] = await Promise.all([
        translate('common_notice'),
        translate(resolveMessageKey(error)),
        translate('ok_component_okline_common_confirm'),
    ])

    Alert.alert(
        title,
        message,
        [
            {
                text: confirmText,
                onPress: async () => {
                    try {
                        await forceLogoutToLogin()
                    } finally {
                        unauthorizedAlertVisible = false
                    }
                },
            },
        ],
        { cancelable: false },
    )
}
/**
 * 统一处理响应错误，异步返回 Promise.reject({code, message, raw})
 */
export function handleResponseError(error) {
    console.error('[ handleResponseError ] >', error)
    // Axios 响应错误（已请求，返回非 2xx）
    // if (error?.data) {
    //     const { code, data } = error

    //     switch (code) {
    //         case 400:
    //             messageKey = data?.message || 'request_param_error'
    //             break
    //         case 401:
    //             messageKey = 'not_logged_in_or_expired'
    //             break
    //         case 403:
    //             messageKey = 'no_permission'
    //             break
    //         case 404:
    //             messageKey = 'interface_not_exist'
    //             break
    //         case 500:
    //             messageKey = 'server_error'
    //             break
    //         default:
    //             messageKey = data?.message || `request_error_${status}`
    //     }
    // }

    // 请求已发出但无响应
    // else if (error?.request) {
    //     messageKey = 'server_no_response'
    //     code = -2
    // }
    // // 网络异常 / 超时 / axios 内部错误
    // else if (error?.message?.includes('timeout')) {
    //     messageKey = 'request_timeout'
    //     code = -3
    // } else if (error?.message) {
    //     messageKey = error.message
    // }

    // // 业务错误（自定义 error.code / error.message）
    // if (!error?.response && error?.raw) {
    //     code = safeGetCode(error)
    //     messageKey = errorCodeMap[code] || 'business_error'
    // }

    const code = safeGetCode(error)

    if (code === 401) {
        showUnauthorizedAlert(error).catch((alertError) => {
            console.error('401弹窗显示失败:', alertError)
            unauthorizedAlertVisible = false
            forceLogoutToLogin()
        })
        return
    }

    showToast(resolveMessageKey(error))

    // return Promise.reject({
    //     code,
    //     message: messageKey,
    //     raw: {
    //         url: error?.config?.url || error?.url,
    //         data: error?.config?.data,
    //         message: error?.message,
    //     },
    // })
}
