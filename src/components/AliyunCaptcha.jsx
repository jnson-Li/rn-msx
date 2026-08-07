import React, {
    forwardRef,
    useCallback,
    useEffect,
    useImperativeHandle,
    useMemo,
    useRef,
    useState,
} from 'react'
import { ActivityIndicator, Modal, Platform, StyleSheet, View } from 'react-native'
import { WebView } from 'react-native-webview'
import { getAliyunCaptchaConfig, normalizeAliyunCaptchaLang } from '@/utils/aliyun-captcha'

const DEFAULT_TIMEOUT = 30000
// onDismiss 理论上会在 iOS 原生 Modal 完全移除后触发。仍保留超时兜底，避免极端的
// 页面卸载/系统中断场景导致调用 verify() 的业务 Promise 永远不结束。
const MODAL_DISMISS_FALLBACK_DELAY = 1000

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.35)',
    },
    loading: {
        width: 56,
        height: 56,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 8,
        backgroundColor: 'rgba(0, 0, 0, 0.72)',
    },
    webview: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'transparent',
    },
})

const createCaptchaHtml = ({ prefix, sceneId, region, lang, nativeVerify }) => {
    const callbacks = nativeVerify
        ? `
        captchaVerifyCallback: function (captchaVerifyParam) {
          if (!captchaVerifyParam) {
            return Promise.resolve({
              captchaResult: false,
              bizResult: false
            });
          }

          var requestId = String(++verifySeq);

          post('verify', {
            requestId: requestId,
            captchaVerifyParam: captchaVerifyParam,
            sceneId: ${JSON.stringify(sceneId)}
          });

          return new Promise(function (resolve) {
            verifyResolvers[requestId] = resolve;
          });
        },
        onBizResultCallback: function (bizResult) {
          if (bizResult !== true) {
            post('fail', { bizResult: bizResult });
          }
        },`
        : `
        success: function (captchaVerifyParam) {
          if (!captchaVerifyParam) {
            post('fail', { message: 'Aliyun CAPTCHA success callback missing captchaVerifyParam' });
            return;
          }

          post('success', {
            captchaVerifyParam: captchaVerifyParam,
            sceneId: ${JSON.stringify(sceneId)}
          });
        },
        fail: function (error) {
          post('fail', error || {});
        },`

    return `
<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
<style>
  html, body, #captcha-element {
    width: 100%;
    height: 100%;
    margin: 0;
    background: transparent;
    font-size: 14px;
  }
  #captcha-button {
    position: fixed;
    left: -9999px;
    top: -9999px;
    width: 1px;
    height: 1px;
    opacity: 0;
     font-size: 14px;
  }
  #aliyunCaptcha-sliding-body #aliyunCaptcha-sliding-text-box .aliyunCaptcha-sliding-text {
    font-size: 14px;
  }
</style>
<script>
  window.AliyunCaptchaConfig = {
    region: ${JSON.stringify(region)},
    prefix: ${JSON.stringify(prefix)}
  };
</script>
<script src="https://o.alicdn.com/captcha-frontend/aliyunCaptcha/AliyunCaptcha.js"></script>
</head>
<body>
<div id="captcha-element"></div>
<button id="captcha-button" type="button">verify</button>
<script>
  (function () {
    var clicked = false;
    var verifySeq = 0;
    var verifyResolvers = {};

    function post(type, payload) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: type, payload: payload || {} }));
    }

    window.__resolveCaptchaVerify = function (requestId, result) {
      var resolve = verifyResolvers[requestId];
      if (!resolve) return;
      delete verifyResolvers[requestId];
      resolve(result);
    };

    function openCaptcha(instance) {
      if (clicked) return;
      clicked = true;

      if (instance && typeof instance.show === 'function') {
        instance.show();
        return;
      }

      var button = document.getElementById('captcha-button');
      if (button) button.click();
    }

    function boot() {
      if (!window.initAliyunCaptcha) {
        post('error', { message: 'Aliyun CAPTCHA script failed to load' });
        return;
      }

      window.initAliyunCaptcha({
        SceneId: ${JSON.stringify(sceneId)},
        prefix: ${JSON.stringify(prefix)},
        mode: 'popup',
        element: '#captcha-element',
        button: '#captcha-button',
        language: ${JSON.stringify(lang)},
        slideStyle: {
          width: 320,
          height: 40
        },
${callbacks}
        onClose: function () {
          post('close');
        },
        getInstance: function (instance) {
          post('ready');
          setTimeout(function () {
            openCaptcha(instance);
          }, 0);
        }
      });
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else {
      boot();
    }
  })();
</script>
</body>
</html>
`
}

const AliyunCaptcha = forwardRef(({ lang = 'en', timeout = DEFAULT_TIMEOUT, onVerify }, ref) => {
    const [visible, setVisible] = useState(false)
    const [webViewMounted, setWebViewMounted] = useState(false)
    const [loading, setLoading] = useState(false)
    const pendingRef = useRef(null)
    const timeoutRef = useRef(null)

    /**
     * 验证码关闭不是一个同步动作，而是两个阶段：
     *
     * 1. React 执行 setVisible(false)，通知原生 Modal 开始 dismiss。
     * 2. iOS 完成 dismiss 动画并触发 onDismiss，原生遮罩才真正离开窗口层级。
     *
     * 以下三个 ref 用来保存这两个阶段之间的状态。之所以使用 ref 而不是 state，
     * 是因为这些值只负责异步流程协调，不参与界面渲染；使用 state 会产生额外 render，
     * 还可能让 WebView 的重复回调读到尚未提交的新状态。
     */
    // 保存“等待原生 onDismiss”的保护定时器；系统漏回调时用它结束业务 Promise。
    const dismissFallbackTimerRef = useRef(null)
    // 暂存 success/null 等关闭结果，必须等 Modal 真正消失后才能交给业务调用方。
    const closeResultRef = useRef(null)
    // 标记关闭流程已经开始，阻止 WebView success/close/error 重复触发关闭。
    const closingRef = useRef(false)
    const webViewRef = useRef(null)

    const finalizeClose = useCallback(() => {
        // onDismiss 和保护定时器可能几乎同时触发；只有仍处于 closing 状态的一方可执行。
        if (!closingRef.current) return

        // 已收到原生 onDismiss 后取消保护定时器，避免稍后再次执行 finalizeClose。
        if (dismissFallbackTimerRef.current) {
            clearTimeout(dismissFallbackTimerRef.current)
            dismissFallbackTimerRef.current = null
        }

        // 必须等原生 Modal 真正 dismiss 后再卸载 WebView 和完成 verify Promise。
        // 如果提前 resolve，业务页会在透明 Modal 仍拦截触摸时显示验证码输入框，
        // 用户看到的结果就是“输入框已经出现，但点击完全无响应”。
        setWebViewMounted(false)
        const pending = pendingRef.current
        const result = closeResultRef.current

        // 先清空所有流程状态，再 resolve 给业务层。这样业务层在 resolve 后立即再次调用
        // verify() 时会创建一轮全新的验证，不会误复用上一轮已经完成的 Promise。
        pendingRef.current = null
        closeResultRef.current = null
        closingRef.current = false
        pending?.resolve(result)
    }, [])

    const close = useCallback(
        (value) => {
            // WebView 的 success/close/error 可能在相邻帧重复到达，只允许首个关闭结果生效。
            if (closingRef.current) return

            // 先锁定关闭状态并保存结果。这里不能立即 resolve：此时 iOS 原生 Modal 仍可能
            // 正在执行 fade dismiss，透明窗口依然能够挡住下方 TextInput 的触摸。
            closingRef.current = true
            closeResultRef.current = value

            // close 可能来自成功、用户取消或加载错误；无论来源如何，都要停止验证总超时，
            // 防止 Modal dismiss 期间总超时再次进入 close(null)。
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current)
                timeoutRef.current = null
            }

            // 这里只负责发起原生 dismiss。WebView 回收和 Promise resolve 都放到
            // finalizeClose 中执行，从而与 iOS 原生窗口生命周期保持一致。
            setVisible(false)
            setLoading(false)

            // 理论上每轮验证只会存在一个保护定时器；先清理旧值可防止快速重复操作遗留任务。
            if (dismissFallbackTimerRef.current) {
                clearTimeout(dismissFallbackTimerRef.current)
            }
            dismissFallbackTimerRef.current = setTimeout(
                finalizeClose,
                // Android 的 RN Modal 没有稳定的 onDismiss 回调，因此更快走兜底；
                // iOS 优先等待真实 onDismiss，只在系统漏回调时才使用 1 秒保护。
                Platform.OS === 'ios' ? MODAL_DISMISS_FALLBACK_DELAY : 250,
            )
        },
        [finalizeClose],
    )

    useEffect(
        () => () => {
            // 组件卸载后定时器回调再 setState 会产生无效更新，因此必须统一清理。
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current)
            }
            if (dismissFallbackTimerRef.current) {
                clearTimeout(dismissFallbackTimerRef.current)
            }

            // 页面在验证码进行中被卸载时主动结束 Promise，避免调用方一直停留在 loading。
            pendingRef.current?.resolve(null)
            pendingRef.current = null
        },
        [],
    )

    const config = useMemo(() => getAliyunCaptchaConfig(), [])
    const html = useMemo(
        () =>
            createCaptchaHtml({
                ...config,
                lang: normalizeAliyunCaptchaLang(lang),
                nativeVerify: !!onVerify,
            }),
        [config, lang, onVerify],
    )

    const resolveCaptchaVerify = useCallback((requestId, passed) => {
        const result = {
            captchaResult: passed,
            bizResult: passed,
        }
        const js = `
        window.__resolveCaptchaVerify &&
        window.__resolveCaptchaVerify(${JSON.stringify(requestId)}, ${JSON.stringify(result)});
        true;
      `
        webViewRef.current?.injectJavaScript(js)
    }, [])

    useImperativeHandle(
        ref,
        () => ({
            verify() {
                if (!config.prefix || !config.sceneId || !config.region) {
                    console.warn('[AliyunCaptcha] CAPTCHA config is incomplete')
                    return Promise.resolve({})
                }

                if (pendingRef.current) {
                    return pendingRef.current.promise
                }

                const promise = new Promise((resolve) => {
                    // pendingRef 让同一轮验证的重复 verify() 调用共享一个 Promise，
                    // 防止同时创建两个 Modal 或两套验证码 WebView。
                    pendingRef.current = { resolve, promise: null }

                    // 正常情况下上一轮 finalizeClose 已清空定时器；这里再次防御性清理，
                    // 保证极端的快速重试不会被上一轮兜底任务提前结束。
                    if (dismissFallbackTimerRef.current) {
                        clearTimeout(dismissFallbackTimerRef.current)
                        dismissFallbackTimerRef.current = null
                    }

                    // 每一轮验证开始前重置关闭状态和关闭结果，避免复用上轮 success/null。
                    closingRef.current = false
                    closeResultRef.current = null

                    // 先挂载 WebView，再显示 Modal；这样 Modal 首次展示时已经拥有完整内容，
                    // 避免 iOS 展示空 Modal 后再插入 WebView 所带来的额外视图层级切换。
                    setWebViewMounted(true)
                    setVisible(true)
                    setLoading(true)

                    // 总超时用于第三方脚本不返回 ready/success/error 的情况。超时也统一走
                    // close -> onDismiss -> finalizeClose，不能绕过原生 dismiss 同步点。
                    if (timeout > 0) {
                        timeoutRef.current = setTimeout(() => close(null), timeout)
                    }
                })

                pendingRef.current.promise = promise
                return promise
            },
        }),
        [close, config, timeout],
    )

    const handleMessage = useCallback(
        (event) => {
            let message

            try {
                message = JSON.parse(event.nativeEvent.data)
            } catch (error) {
                console.warn('[AliyunCaptcha] invalid message:', error)
                return
            }

            if (message.type === 'ready') {
                setLoading(false)
                return
            }

            if (message.type === 'verify') {
                const payload = message.payload || {}

                if (!payload.requestId || !payload.captchaVerifyParam) {
                    console.warn('[AliyunCaptcha] 拼图验证失败: 回调参数不完整', payload)
                    resolveCaptchaVerify(payload.requestId, false)
                    return
                }

                if (!onVerify) {
                    resolveCaptchaVerify(payload.requestId, true)
                    close(payload)
                    return
                }

                Promise.resolve(onVerify(payload))
                    .then((value) => {
                        const passed = !!value
                        resolveCaptchaVerify(payload.requestId, passed)

                        if (passed) {
                            close(value === true ? payload : value)
                        } else {
                            console.warn('[AliyunCaptcha] 拼图验证失败: 业务校验未通过', {
                                payload,
                                result: value,
                            })
                        }
                    })
                    .catch((error) => {
                        console.warn('[AliyunCaptcha] 拼图验证失败: verify callback 异常', error)
                        resolveCaptchaVerify(payload.requestId, false)
                    })
                return
            }

            if (message.type === 'success') {
                close(message.payload || null)
                return
            }

            if (message.type === 'fail') {
                console.warn('[AliyunCaptcha] 拼图验证失败: SDK fail', message.payload || null)
                return
            }

            if (message.type === 'close' || message.type === 'error') {
                console.warn(
                    `[AliyunCaptcha] 拼图验证失败: ${
                        message.type === 'close' ? '用户关闭或未完成验证' : '验证码加载异常'
                    }`,
                    message.payload || null,
                )
                close(null)
            }
        },
        [close, onVerify, resolveCaptchaVerify],
    )

    // 这是 iOS 修复的关键同步点：只有收到 onDismiss，底层原生 Modal 才已经
    // 从窗口层级移除，此后业务页面渲染/聚焦 TextInput 才不会被透明层抢占。
    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={() => close(null)}
            onDismiss={finalizeClose}
        >
            <View style={styles.backdrop} pointerEvents={visible ? 'auto' : 'none'}>
                {webViewMounted ? (
                    <WebView
                        ref={webViewRef}
                        originWhitelist={['*']}
                        source={{ html, baseUrl: 'https://o.alicdn.com' }}
                        javaScriptEnabled
                        domStorageEnabled
                        mixedContentMode="always"
                        onMessage={handleMessage}
                        onError={() => close(null)}
                        style={styles.webview}
                        containerStyle={styles.webview}
                        overScrollMode="never"
                    />
                ) : null}
                {loading && (
                    <View style={styles.loading}>
                        <ActivityIndicator color="#fff" />
                    </View>
                )}
            </View>
        </Modal>
    )
})

AliyunCaptcha.displayName = 'AliyunCaptcha'

export default AliyunCaptcha
