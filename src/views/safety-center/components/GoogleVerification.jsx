import { useState, useEffect, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useWalletAuth } from '@/hooks/useWalletAuth'
import translations from '@/view/login/code-info'
import { useNav } from '@/components/TopNavBar'
import { Button, Spin, Form, Input, App } from 'antd'
import QRCode from 'react-qr-code'
import CodePrompt from '@/view/login/components/CodePrompt'
import { useSelector, useDispatch } from 'react-redux'
import { setUserInfo } from '@/store/auth-slice'
import validator from '@/assets/images/google/validator.png'

import google_bind_authentication from '@/assets/images/google/google_bind_auth.png'
import { setup2FA, enable2FA, sendEmailCode, getUserProfile } from '@/api/auth'
import { useGeeTestCaptcha } from '@/hooks/useGeeTestCaptcha'
import { isAppEnv } from '@/utils/app-env'

const GoogleVerification = () => {
    const { t, i18n } = useTranslation()
    const { setNavConfig } = useNav()
    const dispatch = useDispatch()
    const { message } = App.useApp()
    const { containerRef, captchaObj, ready, showCaptcha, captchaStatus, getValidate, reset } =
        useGeeTestCaptcha()
    const { userInfo } = useSelector((state) => state.auth)
    const navigate = useNavigate()
    const [step, setStep] = useState(1)
    const [form] = Form.useForm()
    const [isFormEmailValid, setIsFormEmailValid] = useState(false)
    const [isFormValid, setIsFormValid] = useState(false)
    const [codeLoading, setCodeLoading] = useState(false)
    const [countdown, setCountdown] = useState(0)
    const [firstMAC, setFirstMAC] = useState(false)
    const [MACCodeModal, setMACCodeModal] = useState(false)
    const [googleSecret, setGoogleSecret] = useState('DBH5G34FAEZWU4i6')

    const timerRef = useRef(null)
    const [BindLoading, setBindLoading] = useState(false)
    // 获取当前语言的翻译
    const currentLang = i18n.language || 'en'
    const t_local = translations[currentLang] || translations.en

    const handleDownload = () => {
        const userAgent = navigator.userAgent || navigator.vendor || window.opera

        // iOS 设备
        if (/iPad|iPhone|iPod/.test(userAgent) && !window.MSStream) {
            window.location.href = 'https://apps.apple.com/app/google-authenticator/id388497605'
        }
        // Android 设备
        else if (/android/i.test(userAgent)) {
            window.location.href =
                'https://play.google.com/store/apps/details?id=com.google.android.apps.authenticator2'
        }
        // 其他设备（PC）
        else {
            window.open('https://support.google.com/accounts/answer/1066447', '_blank')
        }
    }

    const handleDownloadMicrosoftAuthenticator = () => {
        const userAgent = navigator.userAgent || navigator.vendor || window.opera

        // iOS 设备
        if (/iPad|iPhone|iPod/.test(userAgent) && !window.MSStream) {
            window.location.href = 'https://apps.apple.com/app/microsoft-authenticator/id983156458'
        }
        // Android 设备
        else if (/android/i.test(userAgent)) {
            window.location.href =
                'https://play.google.com/store/apps/details?id=com.azure.authenticator'
        }
        // 其他设备（PC）
        else {
            window.open(
                'https://support.microsoft.com/account-billing/use-microsoft-authenticator-app-9783c865-0308-4f47-8af0-93e4d2d9e0b5',
                '_blank'
            )
        }
    }

    const setup2FAHandler = async () => {
        if (BindLoading) {
            return
        }
        setBindLoading(true)
        try {
            const values = await form.validateFields()
            const response = await setup2FA({
                email_code: values.code,
                type: '',
            })
            console.log('[ response.data ] >', response.data)
            if (response.code == 0 && response.data) {
                // 保存返回的数据
                setGoogleSecret(response.data)
                setStep(3)
            } else {
                message.error(response.msg)
            }
        } catch (error) {
            console.error('绑定操作失败:', error)
        } finally {
            setBindLoading(false)
        }
    }

    const verification2FA = async () => {
        if (BindLoading) {
            return
        }
        setBindLoading(true)
        try {
            const values = await form.validateFields()
            const response = await enable2FA({
                '2fa_code': values.googlecode,
                type: '',
            })
            console.log('[ 2fa码返回 ] >', response)
            if (response.code == 0) {
                message.success(t_local.stonks_authenticator_app_bind_success)
                const info = await getUserProfile()
                console.log('[ userInfo ] >', info)
                dispatch(setUserInfo(info.data))
                navigate(-1)
                setStep(1)
            } else {
                message.error(response.msg)
            }
        } catch (error) {
            console.error('操作失败:', error)
        } finally {
            setBindLoading(false)
        }
    }

    // 发送邮箱验证码
    const handleSendCode = async () => {
        if (codeLoading) return
        try {
            // if (!captchaStatus) {
            //     showCaptcha()
            // }
            setCodeLoading(true)
            const response = await sendEmailCode({
                email: userInfo.email,
                code_type: '2fa_enable',
            })
            if (response.code === 0) {
                message.success(t('bind_email_success_sent'))
                setFirstMAC(true)
                setCountdown(60)
                timerRef.current = setInterval(() => {
                    setCountdown((prev) => {
                        if (prev <= 1) {
                            clearInterval(timerRef.current)
                            return 0
                        }
                        return prev - 1
                    })
                }, 1000)
            } else {
                message.error(response.msg || t_local.change_email_error_send_failed)
            }
        } catch (error) {
            console.error('[ 绑定谷歌验证器 ] >', error)
        } finally {
            setCodeLoading(false)
        }
    }
    const handleNext = async () => {
        if (step === 1) {
            setStep(2)
        } else if (step === 2) {
            setup2FAHandler()
        }
    }

    const handlePasteClick = async () => {
        try {
            const clipboardText = await navigator.clipboard.readText()
            form.setFieldValue('googlecode', clipboardText)
            form.validateFields(['googlecode'])
        } catch (err) {
            console.error('无法读取剪贴板内容：', err)
        }
    }

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(googleSecret.secret)
            message.success(t('colisting_share_toast_copied'))
        } catch (err) {
            console.error('复制失败:', err)
        }
    }

    // 动态标题
    const titleTitle = useMemo(() => {
        if (step === 1) {
            return t_local.stonks_authenticator_app_install
        } else if (step === 2) {
            return t_local.security_verification
        } else if (step === 3) {
            return t_local.stonks_authenticator_app_setup
        }
    }, [step])

    useEffect(() => {
        setNavConfig({
            title: titleTitle,
        })
    }, [setNavConfig, step])

    return (
        <div className="flex flex-1 flex-col items-center justify-center">
            {step == 1 && (
                <div className="flex w-full flex-col items-center justify-center gap-2">
                    <div className="mt-6 flex flex-row items-center justify-center gap-6">
                        <div className="flex flex-col items-center gap-2">
                            <img src={google_bind_authentication} alt="" className="w-[100px]" />
                            {!isAppEnv() && (
                                <div
                                    onClick={handleDownload}
                                    className="rounded-full border border-[--color-text] px-4 py-2 text-center text-sm text-[--color-text]"
                                >
                                    {t_local.google_download_from_store}
                                </div>
                            )}
                        </div>
                        <div className="flex flex-col items-center gap-2">
                            <div className="flex h-[100px] w-[100px] flex-col items-center justify-center">
                                <img src={validator} alt="" className="w-[80px]" />
                            </div>

                            {!isAppEnv() && (
                                <div
                                    onClick={handleDownloadMicrosoftAuthenticator}
                                    className="rounded-full border border-[--color-text] px-4 py-2 text-center text-sm text-[--color-text]"
                                >
                                    {t_local.google_download_from_store}
                                </div>
                            )}
                        </div>
                    </div>
                    <Button onClick={handleNext} loading={BindLoading} className="mt-20">
                        <p>{t('change_email_next')}</p>
                    </Button>
                </div>
            )}
            {step == 2 && (
                <Form
                    form={form}
                    layout="vertical"
                    style={{ width: '100%', marginTop: '20px' }}
                    onFieldsChange={() => {
                        const hasErrors = form.getFieldsError().some(({ errors }) => errors.length)
                        const allTouched = form.isFieldsTouched(true)
                        setIsFormEmailValid(allTouched && !hasErrors)
                    }}
                >
                    <Form.Item
                        label={
                            <span className="text-[12px] text-[--color-text-weak]">
                                {t_local.security_email_code}
                            </span>
                        }
                        name="code"
                        rules={[
                            {
                                required: true,
                                max: 6,
                                pattern: /^\d{6}$/,
                                message: t_local.login_code_check,
                            },
                        ]}
                    >
                        <Input
                            suffix={
                                <div className="flex flex-row items-center">
                                    <div
                                        className={`mr-1 cursor-pointer items-center justify-center rounded-full p-0`}
                                    >
                                        {codeLoading ? (
                                            <Spin
                                                className="text-[--color-text-subtle]"
                                                size="small"
                                            />
                                        ) : (
                                            <div
                                                className={`${countdown > 0 ? 'bg-[--color-text-placeholder] text-[--color-text-subtle]' : 'bg-[--color-text-green] text-[#000]'} mr-1 rounded-lg px-2 py-1 text-[12px]`}
                                                onClick={() => {
                                                    countdown == 0 && handleSendCode()
                                                }}
                                            >
                                                {countdown > 0
                                                    ? `${t_local.login_code_time + countdown}S`
                                                    : !firstMAC
                                                      ? t_local.login_send_code
                                                      : t_local.login_resend_code}
                                            </div>
                                        )}
                                    </div>

                                    <i
                                        className={`iconfont cursor-pointer text-[14px] text-[--color-icon-weak]`}
                                        onClick={() => setMACCodeModal(true)}
                                    >
                                        &#xe6b9;
                                    </i>
                                </div>
                            }
                            type="number"
                            className="h-12 w-full"
                            placeholder={t_local.stonks_input_captcha}
                        />
                    </Form.Item>
                    <Form.Item>
                        <Button
                            onClick={handleNext}
                            loading={BindLoading}
                            disabled={!isFormEmailValid}
                            className="mt-10"
                        >
                            <p>{t('change_email_next')}</p>
                        </Button>
                    </Form.Item>
                </Form>
            )}
            {step === 3 && (
                <>
                    <div className="my-4 flex w-full flex-row items-center gap-1 rounded-xl border-[--color-border-line] bg-[--color-border-header] p-3 text-[12px] font-semibold leading-3 text-[--color-text]">
                        <i className="iconfont icon-a-tixing2 text-sm text-[--color-text]" />
                        <p>{t_local.google_save_key_tip}</p>
                    </div>
                    <div
                        className="mt-8 flex flex-row items-center justify-center bg-[--color-text]"
                        style={{ height: 102, width: 102 }}
                    >
                        <QRCode value={googleSecret.qr_code} size={100} level="M" />
                    </div>
                    <div className="mt-4 w-full px-11 text-center text-sm text-[--color-text]">
                        <p className="text-center">
                            {t_local.stonks_authenticator_app_scan_qr_or_key}
                        </p>
                    </div>
                    <div className="my-10 flex w-full flex-row items-center justify-between gap-1 rounded-xl border-[--color-border-line] bg-[--color-border-header] p-3 leading-3 text-[--color-text]">
                        <p className="w-4/5 whitespace-normal break-words text-[14px] font-medium leading-5">
                            {googleSecret.secret}
                        </p>
                        <i
                            className="iconfont icon-copy2 text-sm text-[--color-text]"
                            onClick={handleCopy}
                        />
                    </div>
                    <Form
                        form={form}
                        layout="vertical"
                        style={{ width: '100%' }}
                        onFieldsChange={() => {
                            const hasErrors = form
                                .getFieldsError()
                                .some(({ errors }) => errors.length)
                            const allTouched = form.isFieldsTouched(true)
                            setIsFormValid(allTouched && !hasErrors)
                        }}
                    >
                        <Form.Item
                            label={
                                <span className="text-[12px] text-[--color-text-weak]">
                                    {t_local.stonks_authenticator_app_code}
                                </span>
                            }
                            name="googlecode"
                            rules={[
                                {
                                    required: true,
                                    max: 6,
                                    pattern: /^\d{6}$/,
                                    message: t_local.stonks_valid_captcha_6digits,
                                },
                            ]}
                        >
                            <Input
                                suffix={
                                    <div
                                        className="flex flex-row items-center text-[12px] font-medium text-[#55B813]"
                                        onClick={handlePasteClick}
                                    >
                                        {t_local.security_paste}
                                    </div>
                                }
                                type="number"
                                className="h-12 w-full"
                                placeholder={t_local.stonks_input_captcha}
                            />
                        </Form.Item>
                        <Form.Item>
                            <Button
                                onClick={verification2FA}
                                disabled={!isFormValid}
                                className="mt-10"
                            >
                                <p>{t('change_email_next')}</p>
                            </Button>
                        </Form.Item>
                    </Form>
                </>
            )}
            <CodePrompt open={MACCodeModal} onClose={() => setMACCodeModal(false)} />
        </div>
    )
}
export default GoogleVerification
